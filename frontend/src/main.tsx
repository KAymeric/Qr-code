import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import './index.css'
import App from './App.tsx'
import Appointment from './components/Appointment.tsx'
import Client from './components/Client.tsx'
import Pharmacist from './components/Pharmacist.tsx'
import PrescriptionView from './components/PrescriptionView.tsx'

const router = createBrowserRouter([
  { path: '/', Component: App },
  { path: '/mes-ordonnances', Component: Client },
  { path: '/comptoir', Component: Pharmacist },
  { path: '/rendez-vous', Component: Appointment },
  { path: '/ordonnance/:uuid', Component: PrescriptionView },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
