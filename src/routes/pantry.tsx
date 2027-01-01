import { createFileRoute } from '@tanstack/react-router';
import Screen from '../features/Pantry';
export const Route = createFileRoute('/pantry')({component: Screen, head: () => ({meta:[{title:'Pantry | GroceryAI'},{name:'description',content:'GroceryAI household grocery companion — pantry.'},{property:'og:title',content:'Pantry | GroceryAI'},{property:'og:description',content:'Your household grocery companion.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]})});
