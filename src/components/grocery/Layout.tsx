import { useEffect, type ReactNode } from 'react';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { WifiOff, Link2Off } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { NotificationProvider } from '../../contexts/NotificationContext';
import { useOnlineStatus } from '../../pwa/useOnlineStatus';
import Navigation from './Navigation';
export function GroceryLayout({children}:{children:ReactNode}){const auth=useAuth();return <NotificationProvider householdId={auth.household.household?.id||null}><Shell>{children}</Shell></NotificationProvider>;}
function Shell({children}:{children:ReactNode}){const {user,loading}=useAuth();const pathname=useRouterState({select:s=>s.location.pathname});const navigate=useNavigate();const configured=!!import.meta.env['VITE_API_URL'];const authPage=pathname==='/login'||pathname==='/register';const online=useOnlineStatus();useEffect(()=>{if(configured&&!loading&&!user&&!authPage)void navigate({to:'/login',replace:true});},[configured,loading,user,authPage,navigate]);if(configured&&!loading&&!user&&!authPage)return <div className="empty-state">Please sign in to continue.</div>;return <div className={authPage?'auth-layout':'app-layout'}>{!authPage&&<Navigation/>}<div className="workspace">{!configured&&<div className="connection-banner" role="status"><Link2Off size={15}/><span>Application service not connected. Household information and actions are unavailable.</span></div>}{!online&&<div className="connection-banner"><WifiOff size={15}/><span>You’re offline. Offline shopping and synchronization are unavailable.</span></div>}{children}</div></div>;}
