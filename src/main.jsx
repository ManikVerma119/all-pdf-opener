import Login from './pages/Login'
import Account from './pages/Account'
import {AuthProvider} from './utils/auth'
import {Component} from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter,Routes,Route,Navigate} from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Reader from './pages/Reader'
import ToolPage from './pages/ToolPage'
import './index.css'
class Boundary extends Component{state={bad:false};static getDerivedStateFromError(){return{bad:true}}
  render(){return this.state.bad?<p className="p-8">Something went wrong. Please reload the page.</p>:this.props.children}}
createRoot(document.getElementById('root')).render(<Boundary><AuthProvider><BrowserRouter><Routes><Route element={<Layout/>}>
  <Route path="login" element={<Login/>}/><Route path="account" element={<Account/>}/><Route index element={<Home/>}/><Route path="reader" element={<Reader/>}/><Route path="tools/:id" element={<ToolPage/>}/><Route path="*" element={<Navigate to="/"/>}/>
</Route></Routes></BrowserRouter></AuthProvider></Boundary>)
