export class CollectionStopped extends Error {
  constructor(reason='paused'){super(reason);this.reason=reason;}
}

export class EvidenceWithheld extends Error {
  constructor(reason){super(reason);this.diagnostic=reason;}
}

export class SourceFailure extends Error {
  constructor(reason){super(reason);this.diagnostic=reason;}
}

export function diagnostic(error){
  if(error?.diagnostic)return error.diagnostic;
  if(error?.retryAt && !error.status)return 'cooldown';
  if(error?.status===429)return 'rate_limit';
  if([401,403].includes(error?.status))return 'access';
  if(Number.isInteger(error?.status))return 'http';
  return 'parsing';
}
