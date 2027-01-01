import { createFileRoute } from '@tanstack/react-router';
import Screen from '../features/Shopping';
export const Route = createFileRoute('/shopping')({component: Screen, head: () => ({meta:[{title:'Shopping | GroceryAI'},{name:'description',content:'GroceryAI household grocery companion — shopping.'},{property:'og:title',content:'Shopping | GroceryAI'},{property:'og:description',content:'Your household grocery companion.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]})});
