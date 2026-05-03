import { redirect } from 'next/navigation';

export default function CommissionsRedirectPage() {
  redirect('/orders?tab=commissions');
}
