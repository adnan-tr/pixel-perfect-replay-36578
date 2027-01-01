import { createFileRoute } from '@tanstack/react-router';
import Screen from '../features/Purchases';
export const Route = createFileRoute('/purchases')({component: Screen, head: () => ({meta:[{title:'Purchases | GroceryAI'},{name:'description',content:'GroceryAI household grocery companion — purchases.'},{property:'og:title',content:'Purchases | GroceryAI'},{property:'og:description',content:'Your household grocery companion.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]})});
