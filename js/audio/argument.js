import { RECORDING_SECONDS } from '../data/gallery.js';

// Boundaries of untranscoded MP3 packets, chosen inside quiet intervals.
// These are delivery units, independent of both speakers and chapters.
export const RECORDING_PARTS = [
  0, 771.624, 1635.36, 2418.792, 3233.688, 3961.248,
  4787.976, 5526.624, 6340.776, 7125, 7995.672, 8776.536,
].map((start,i)=>({start,file:'part-'+String(i).padStart(2,'0')+'.mp3'}));

export function recordingPartAt(seconds) {
  return RECORDING_PARTS.findLastIndex(part=>part.start<=seconds);
}

// A single media element owns the playback clock. Keep only the current
// part and the next in memory. Some static hosts ignore byte ranges, so use
// a local object URL for each HTTP response to keep all positions seekable.
export function argumentRecording(asset,muted,changed,failed) {
  const media=new Audio(), cache=new Map();
  let index=-1, pending=null, playing=false, disposed=false, generation=0;
  media.preload='auto';
  media.muted=muted;
  const last=RECORDING_PARTS.length-1;
  const start=()=>RECORDING_PARTS[index]?.start||0;
  function release(key) {
    const item=cache.get(key);
    item.abort.abort();
    if(item.url)URL.revokeObjectURL(item.url);
    cache.delete(key);
  }
  function source(key) {
    if(cache.has(key))return cache.get(key).promise;
    const src=asset(RECORDING_PARTS[key].file);
    if(!/^https?:$/.test(location.protocol)||src.startsWith('data:'))return Promise.resolve(src);
    const item={abort:new AbortController()};
    item.promise=fetch(src,{signal:item.abort.signal}).then(response=>{
      if(!response.ok)throw new Error('Recording unavailable');
      return response.blob();
    }).then(blob=>{
      if(item.abort.signal.aborted)return;
      item.url=URL.createObjectURL(blob);
      return item.url;
    }).catch(error=>{
      if(cache.get(key)===item)release(key);
      throw error;
    });
    cache.set(key,item);
    return item.promise;
  }
  function fail(error) {
    if(disposed||error?.name==='AbortError')return;
    playing=false;
    media.pause();
    if(error?.name!=='NotAllowedError')failed();
    changed();
  }
  function begin() {
    if(!playing||pending!==null||disposed)return;
    const token=generation;
    media.play().catch(error=>{if(generation===token)fail(error);});
  }
  function seek(value,force=false) {
    const seconds=Math.max(0,Math.min(value,RECORDING_SECONDS));
    const next=recordingPartAt(seconds);
    if(!force && next===index) {
      if(pending!==null)pending=seconds;
      else media.currentTime=seconds-start();
      return;
    }
    const token=++generation;
    index=next;
    pending=seconds;
    media.pause();
    for(const key of cache.keys())if(key!==next&&key!==next+1)release(key);
    source(index).then(src=>{
      if(disposed||generation!==token)return;
      media.src=src;
      media.playbackRate=media.defaultPlaybackRate;
      media.currentTime=pending-start();
      pending=null;
      begin();
      changed();
    }).catch(error=>{if(generation===token)fail(error);});
  }
  media.ontimeupdate=()=>{
    const next=RECORDING_PARTS[index+1];
    if(playing && pending===null && next && next.start-start()-media.currentTime<25 && !cache.has(index+1)){
      // Speculative failure must not stop the currently playing recording.
      source(index+1).catch(()=>{});
    }
  };
  media.onended=()=>{
    if(disposed || pending!==null || !media.ended)return;
    if(index<last)seek(RECORDING_PARTS[index+1].start);
    else {playing=false;changed();}
  };
  media.onerror=()=>{if(media.error && pending===null)fail(media.error);};
  media.onplay=media.onpause=media.onseeked=()=>{if(!disposed)changed();};
  return {
    get currentTime(){
      if(pending!==null)return pending;
      if(index===last && media.ended)return RECORDING_SECONDS;
      // A seek landing a fraction of a millisecond early still selects
      // the requested caption when the player is paused.
      return Math.round((start()+media.currentTime)*1000)/1000;
    },
    set currentTime(seconds){seek(seconds);},
    get paused(){return !playing;},
    get ended(){return this.currentTime>=RECORDING_SECONDS;},
    get seeking(){return pending!==null||media.seeking;},
    get readyState(){return pending===null?media.readyState:0;},
    get muted(){return media.muted;}, set muted(value){media.muted=value;},
    get volume(){return media.volume;}, set volume(value){media.volume=value;},
    set playbackRate(rate){media.defaultPlaybackRate=media.playbackRate=rate;},
    play(retry=false) {
      playing=true;
      if(retry||media.error)seek(this.currentTime,true);
      else begin();
    },
    pause(){playing=false;media.pause();},
    dispose() {
      disposed=true;
      playing=false;
      media.pause();
      media.removeAttribute('src');
      media.load();
      for(const key of cache.keys())release(key);
    },
  };
}
