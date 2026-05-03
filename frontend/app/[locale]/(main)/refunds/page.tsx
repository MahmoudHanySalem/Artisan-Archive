import { redirect } from 'next/navigation';

export default function RefundsRedirectPage() {
  redirect('/orders?tab=refunds');
}
