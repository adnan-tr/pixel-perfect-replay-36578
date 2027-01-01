import { createFileRoute } from '@tanstack/react-router';
import Screen from '../features/Assistant';
export const Route = createFileRoute('/assistant')({component: Screen, head: () => ({meta:[{title:'Assistant | GroceryAI'},{name:'description',content:'GroceryAI household grocery companion — assistant.'},{property:'og:title',content:'Assistant | GroceryAI'},{property:'og:description',content:'Your household grocery companion.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]})});
