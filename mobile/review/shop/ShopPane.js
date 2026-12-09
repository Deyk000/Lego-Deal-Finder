import React,{useEffect,useRef,useState} from 'react';
import {ScrollView} from 'react-native';
import {PhotoViewport} from './photoViewport';

// Keep the same native scroll view when it moves between single and dual panes.
export default function ShopPane({route,ready,visible,offset,rememberScroll,children,...props}){
  const scroll=useRef(null), frame=useRef(0), content=useRef(0), applied=useRef(false);
  const [window,setWindow]=useState({top:0,height:0});
  function restore(){
    if(!ready||!visible||applied.current||!frame.current||!content.current)return;
    if(offset>0 && content.current<offset+frame.current-1)return;
    applied.current=true;
    if(offset>0)scroll.current?.scrollTo({y:offset,animated:false});
  }
  useEffect(restore,[route,ready,visible,offset]);
  return <PhotoViewport.Provider value={{...window,visible}}><ScrollView {...props} ref={scroll} scrollEventThrottle={64} keyboardShouldPersistTaps="handled"
    onLayout={event=>{frame.current=event.nativeEvent.layout.height;
      setWindow(previous=>previous.height===frame.current?previous:{...previous,height:frame.current});restore();}}
    onContentSizeChange={(_,height)=>{content.current=height;restore();}}
    onScroll={event=>{
      if(!visible||!frame.current)return;
      const y=event.nativeEvent.contentOffset.y;
      const top=Math.max(0,Math.floor(y/128)*128);
      setWindow(previous=>previous.top===top?previous:{...previous,top});
      if(!ready)return;
      if(y>0||applied.current){applied.current=true;rememberScroll(route,y);}
    }}>{children}</ScrollView></PhotoViewport.Provider>;
}
