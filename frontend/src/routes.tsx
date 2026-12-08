import { redirect, type RouteObject } from 'react-router'
import App from './App.tsx'
import Appointment from './components/Appointment.tsx'
import Client from './components/Client.tsx'
import Comptoir from './comptoir/Comptoir.tsx'
import ComptoirLayout from './comptoir/ComptoirLayout.tsx'
import Connexion from './comptoir/Connexion.tsx'
import OrdonnanceComptoir from './comptoir/OrdonnanceComptoir.tsx'

export const routes: RouteObject[] = [
  { path: '/', Component: App },
  { path: '/mes-ordonnances', Component: Client },
  { path: '/rendez-vous', Component: Appointment },
  {
    Component: ComptoirLayout,
    children: [
      { path: '/comptoir', Component: Comptoir },
      { path: '/comptoir/ordonnance', Component: OrdonnanceComptoir },
      { path: '/connexion', Component: Connexion },
    ],
  },
  { path: '*', loader: () => redirect('/comptoir') },
]
