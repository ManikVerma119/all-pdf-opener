"""Razorpay checkout. Secrets come only from environment variables."""
import base64, hashlib, hmac, json, os, urllib.request
from fastapi import APIRouter, Header, HTTPException, Request

SB_URL = "https://pcfdchdbqmgrqyvojyla.supabase.co"
SB_KEY = "sb_publishable_LGh0QUcFNaVnt9zqxL90bQ_s9i1mBnA"
PLANS = {"trial": (10, 10), "monthly": (99, 30), "yearly": (999, 365)}  # rupees, days
router = APIRouter(prefix="/api/pay")
dotenv = os.path.join(os.path.dirname(__file__), ".env")  # local runs
if os.path.exists(dotenv):
    for line in open(dotenv, encoding="utf-8-sig"):
        k, sep, v = line.strip().partition("=")
        if sep and not k.startswith("#"): os.environ.setdefault(k.strip(), v.strip())
env = lambda k: os.environ.get(k, "").strip()
enabled = lambda: all(env(k) for k in ("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "SUPABASE_SERVICE_KEY"))

def http(url, headers, data=None):
    req = urllib.request.Request(url, data=None if data is None else json.dumps(data).encode(),
                                 headers={**headers, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        body = r.read()
        return json.loads(body) if body else None

def razorpay(path, data=None):
    token = base64.b64encode(f"{env('RAZORPAY_KEY_ID')}:{env('RAZORPAY_KEY_SECRET')}".encode()).decode()
    return http("https://api.razorpay.com/v1/" + path, {"Authorization": "Basic " + token}, data)

def user_id(auth):
    try: return http(f"{SB_URL}/auth/v1/user", {"apikey": SB_KEY, "Authorization": auth})["id"]
    except Exception: raise HTTPException(401, "Please sign in again")

def signed(message: bytes, signature: str, secret: str):
    return bool(secret) and hmac.compare_digest(hmac.new(secret.encode(), message, hashlib.sha256).hexdigest().encode(), signature.encode())

def grant(order, payment_id):
    plan, uid = order["notes"].get("plan"), order["notes"].get("uid")
    if plan not in PLANS or order["status"] != "paid" or order["amount_paid"] < PLANS[plan][0] * 100:
        raise HTTPException(400, "Payment is not complete")
    key = env("SUPABASE_SERVICE_KEY")
    headers = {"apikey": key, **({"Authorization": "Bearer " + key} if key.startswith("eyJ") else {})}
    http(f"{SB_URL}/rest/v1/rpc/grant_payment", headers, {"pid": payment_id, "user_id": uid, "plan_days": PLANS[plan][1]})

@router.get("/config")
def config(): return {"enabled": enabled()}

@router.post("/order")
def order(body: dict, authorization: str = Header("")):
    if not enabled(): raise HTTPException(503, "Online payment is currently unavailable")
    plan = body.get("plan")
    if plan not in PLANS: raise HTTPException(400, "Unknown plan")
    o = razorpay("orders", {"amount": PLANS[plan][0] * 100, "currency": "INR", "notes": {"plan": plan, "uid": user_id(authorization)}})
    return {"order_id": o["id"], "amount": o["amount"], "key": env("RAZORPAY_KEY_ID")}

@router.post("/verify")
def verify(body: dict, authorization: str = Header("")):
    oid, pid, sig = (str(body.get(k, "")) for k in ("razorpay_order_id", "razorpay_payment_id", "razorpay_signature"))
    if not enabled() or not signed(f"{oid}|{pid}".encode(), sig, env("RAZORPAY_KEY_SECRET")): raise HTTPException(400, "Invalid payment")
    o = razorpay("orders/" + oid)
    if o["notes"].get("uid") != user_id(authorization): raise HTTPException(403, "This payment belongs to another account")
    grant(o, pid)
    return {"ok": True}

@router.post("/webhook")  # covers the case where the user closes the page after paying
async def webhook(request: Request, x_razorpay_signature: str = Header("")):
    raw = await request.body()
    if not enabled() or not signed(raw, x_razorpay_signature, env("RAZORPAY_WEBHOOK_SECRET")): raise HTTPException(400, "Invalid signature")
    event = json.loads(raw)
    if event.get("event") == "order.paid":
        p = event["payload"]; grant(p["order"]["entity"], p["payment"]["entity"]["id"])
    return {"ok": True}
