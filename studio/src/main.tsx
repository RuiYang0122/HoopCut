import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'

import { LocaleProvider } from './LocaleProvider'
import { Demo } from './components/Demo'
import { Layout } from './components/Layout'
import { Task } from './components/Task'
import { Workbench } from './components/Workbench'
import './style.css'

const router = createBrowserRouter([{
  path: '/',
  element: <Layout />,
  children: [
    { index: true, element: <Workbench /> },
    { path: 'demo', element: <Demo /> },
    { path: 'progress/:taskId', element: <Task /> },
    { path: 'result/:taskId', element: <Task resultPage /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ],
}])

createRoot(document.getElementById('root')!).render(<StrictMode><LocaleProvider><RouterProvider router={router} /></LocaleProvider></StrictMode>)
