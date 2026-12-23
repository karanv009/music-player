import { useFocusEffect, useLocalSearchParams, router } from "expo-router";
import { useCallback } from "react";
export default function LibraryLink() {
  const {section,playlistId}=useLocalSearchParams<{section?:string;playlistId?:string}>();
  useFocusEffect(useCallback(()=>{
    router.dismissTo({pathname:"/tabs",params:{section:section||"downloads",playlistId:playlistId||"",request:String(Date.now())}});
  },[section,playlistId]));
  return null;
}
