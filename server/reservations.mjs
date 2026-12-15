// Shared by the independent name, lesson and case search counters. Reserve
// before calling the provider, in one synchronous operation on the Account.
export function reserve(kv, now, bucket, limit) {
  const day=Math.floor(now/86400000);
  const prior=kv.get(bucket);
  const count=prior?.day===day ? prior.count : 0;
  if(count>=limit || now-(prior?.at??-Infinity)<1500)return false;
  kv.put(bucket,{day,count:count+1,at:now});
  return true;
}
