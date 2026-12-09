import React,{useEffect,useRef} from 'react';
import {ScrollView} from 'react-native';

// Keep the same native scroll view when it moves between single and dual panes.
export default function ShopPane({route,ready,visible,offset,rememberScroll,children,...props}){
  const scroll=useRef(null), frame=useRef(0), content=useRef(0), applied=useRef(false);
  function restore(){
    if(!ready||!visible||applied.current||!frame.current||!content.current)return;
    if(offset>0 && content.current<offset+frame.current-1)return;
    applied.current=true;
    if(offset>0)scroll.current?.scrollTo({y:offset,animated:false});
  }
  useEffect(restore,[route,ready,visible,offset]);
  return <ScrollView {...props} ref={scroll} scrollEventThrottle={64} keyboardShouldPersistTaps="handled"
    onLayout={event=>{frame.current=event.nativeEvent.layout.height;restore();}}
    onContentSizeChange={(_,height)=>{content.current=height;restore();}}
    onScroll={event=>{
      if(!ready||!visible||!frame.current)return;
      const y=event.nativeEvent.contentOffset.y;
      if(y>0||applied.current){applied.current=true;rememberScroll(route,y);}
    }}>{children}</ScrollView>;
}
