import { Route, Routes } from 'react-router-dom'
import MainLayout from './components/MainLayout'
import Chat from './pages/Chat'
import Home from './pages/Home'
import Login from './pages/Login'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import Reels from './pages/Reels'
import Register from './pages/Register'
import Search from './pages/Search'

// All pages of the app.
// Pages inside <MainLayout> need a login and get the menu around them.
function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/reels" element={<Reels />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/search" element={<Search />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/:username" element={<Profile />} />
      </Route>
    </Routes>
  )
}

export default App
