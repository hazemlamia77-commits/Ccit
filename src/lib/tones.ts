/** Pure badge-tone helpers — safe for server AND client modules. */

export function statusTone(status: string): string {
  switch (status) {
    case 'new':
    case 'open':
      return 'bg-blue-100 text-blue-700';
    case 'confirmed':
    case 'in_progress':
      return 'bg-sky-100 text-sky-700';
    case 'processing':
    case 'waiting':
      return 'bg-amber-100 text-amber-700';
    case 'ready':
      return 'bg-indigo-100 text-indigo-700';
    case 'shipped':
      return 'bg-purple-100 text-purple-700';
    case 'delivered':
    case 'resolved':
      return 'bg-ccit-green/15 text-ccit-green-dark';
    case 'cancelled':
    case 'lost':
    case 'rejected':
      return 'bg-red-100 text-red-600';
    case 'closed':
      return 'bg-black/10 text-black/55';
    default:
      return 'bg-black/8 text-black/55';
  }
}

export function payTone(status: string): string {
  switch (status) {
    case 'paid':
      return 'bg-ccit-green/15 text-ccit-green-dark';
    case 'partial':
      return 'bg-amber-100 text-amber-700';
    case 'refunded':
      return 'bg-sky-100 text-sky-700';
    default:
      return 'bg-red-50 text-red-500';
  }
}
