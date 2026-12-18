const claims: symbol[] = $state([]);

export function claimToaster(token: symbol): () => void {
  claims.push(token);
  return () => {
    const index = claims.indexOf(token);
    if (index !== -1) claims.splice(index, 1);
  };
}

export function isToasterOwner(token: symbol): boolean {
  return claims[0] === token;
}
