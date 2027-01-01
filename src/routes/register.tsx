import { createFileRoute } from '@tanstack/react-router';
import Screen from '../features/Register';
export const Route = createFileRoute('/register')({component: Screen, head: () => ({meta:[{title:'Register | GroceryAI'},{name:'description',content:'GroceryAI household grocery companion — register.'},{property:'og:title',content:'Register | GroceryAI'},{property:'og:description',content:'Your household grocery companion.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]})});
