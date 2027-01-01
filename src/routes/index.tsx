import { createFileRoute } from '@tanstack/react-router';
import Home from '../features/Home';
export const Route = createFileRoute('/')({component: Home, head: () => ({meta:[{title:'Home | GroceryAI'},{name:'description',content:'Your household grocery overview.'},{property:'og:title',content:'Home | GroceryAI'},{property:'og:description',content:'Your household grocery overview.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]})});
