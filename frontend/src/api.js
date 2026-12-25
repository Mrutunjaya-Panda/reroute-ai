export async function api(path, {body,token,signal} = {}) {
  const response = await fetch('/api/'+path, {method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',
    mode:'same-origin',signal:signal ? AbortSignal.any([signal,AbortSignal.timeout(30000)]) : AbortSignal.timeout(30000),
    ...(body && {body:JSON.stringify(body),headers:{'Content-Type':'application/json','X-CSRF-Token':token}})});
  if (!response.ok) throw Object.assign(Error('Request failed'),{status:response.status});
  return response.json();
}
export const problem = e => ({400:'Use sample details only. Leave out addresses, numbers and links.',
  401:'Sign in again to continue.',403:'Session changed. Refresh before trying again.',
  404:'This conversation has expired.',409:'This case is no longer available. Refresh to check ownership.',
  429:'Too many requests. Wait a minute before trying again.'})[e.status] ?? 'Connection delayed. Check the latest messages before trying again.';
