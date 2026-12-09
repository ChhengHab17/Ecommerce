import { redirect } from 'next/navigation';

// There is no landing page: the shop starts at the product list.
export default function Index() {
  redirect('/products');
}
