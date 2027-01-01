import { createFileRoute } from '@tanstack/react-router';
import Screen from '../features/Receipts';
export const Route = createFileRoute('/receipts')({component: Screen, head: () => ({meta:[{title:'Receipts | GroceryAI'},{name:'description',content:'GroceryAI household grocery companion — receipts.'},{property:'og:title',content:'Receipts | GroceryAI'},{property:'og:description',content:'Your household grocery companion.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]})});
