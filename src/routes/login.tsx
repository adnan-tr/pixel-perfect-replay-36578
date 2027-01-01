import { createFileRoute } from '@tanstack/react-router';
import Screen from '../features/Login';
export const Route = createFileRoute('/login')({component: Screen, head: () => ({meta:[{title:'Login | GroceryAI'},{name:'description',content:'GroceryAI household grocery companion — login.'},{property:'og:title',content:'Login | GroceryAI'},{property:'og:description',content:'Your household grocery companion.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]})});
