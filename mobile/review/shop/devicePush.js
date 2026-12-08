export const pushSupported=false;
export function listenForPush(){ return ()=>{}; }
export async function changePush(){ throw Error('A native development build is required'); }

export async function testPush(){ throw Error('A native development build is required'); }
