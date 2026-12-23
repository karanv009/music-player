import PlaylistPage from "@/components/PlaylistPage";
// music-player smooth rows v1
import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { colors, typography } from "@/theme/tokens";
import { HOME_FEED } from "@/data/home";
import FeedSource from "@/components/SwipeHomeFeed";
import LibrarySource from "@/components/SwipeLibraryPage";

const HomeFeed = React.memo(FeedSource);
const LibraryPage = React.memo(LibrarySource);
const pages = ["home","downloads","playlists","favorites"] as const;
const labels = ["Home","Downloads","Playlists","Favourites"];
export default function MainPager() {
  const {section,playlistId,request} = useLocalSearchParams<{section?:string;playlistId?:string;request?:string}>();
  const { width: windowWidth } = useWindowDimensions();
  const [width,setWidth] = useState(windowWidth);
  const [index,setIndex] = useState(0);
  const [opened,setOpened] = useState<string | undefined>();
  const scroll = useRef<React.ComponentRef<typeof Animated.ScrollView>>(null);
  const x = useRef(new Animated.Value(0)).current;
  const current = useRef(0);
  const requested = useRef<number | null>(null);
  const select = React.useCallback((i:number, animate=true) => {
    Keyboard.dismiss();
    current.current=i;
    setIndex(i);
    requested.current=animate ? i : null;
    scroll.current?.scrollTo({x:i*width,animated:animate});
    if (!animate) x.setValue(i*width);
  },[width,x]);
  const showPlaylist = React.useCallback((id?:string)=>{setOpened(id);select(2)},[select]);
  useEffect(()=>{
    const target=current.current*width;
    x.setValue(target);
    scroll.current?.scrollTo({x:target,animated:false});
  },[width,x]);
  useEffect(()=>{
    if (!request && !section && !playlistId) return;
    const target=playlistId ? 2 : pages.findIndex(p=>p===section);
    setOpened(playlistId || undefined);
    current.current=target<0?1:target;
    setIndex(current.current);
    requested.current=null;
    const pos=current.current*width;
    x.setValue(pos);
    scroll.current?.scrollTo({x:pos,animated:false});
    router.setParams({section:"",playlistId:"",request:""});
  },[section,playlistId,request,width,x]);
  const slot=(width-24)/4;
  const translateX=x.interpolate({inputRange:[0,Math.max(1,width)*3],outputRange:[0,slot*3],extrapolate:"clamp"});
  return <SafeAreaView edges={["top"]} style={s.root} onLayout={e=>{
    const w=e.nativeEvent.layout.width; if(w>0 && w!==width)setWidth(w);
  }}>
    <LinearGradient pointerEvents="none" colors={[colors.ambientGlowTop,colors.surface]} style={s.glow}/>
    <View style={s.header}>
      <Text style={s.greeting} numberOfLines={1} adjustsFontSizeToFit>{HOME_FEED.greeting}</Text>
      <Pressable accessibilityLabel="Search" accessibilityRole="button" style={s.action} onPress={()=>router.push("/tabs/search")}>
        <Ionicons name="search-outline" size={23} color={colors.onSurface}/>
      </Pressable>
      <Pressable accessibilityLabel="Settings" accessibilityRole="button" style={s.action} onPress={()=>router.push("/settings")}>
        <Ionicons name="settings-outline" size={22} color={colors.onSurface}/>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Open downloads" style={s.action} onPress={()=>select(1)}><Image source={HOME_FEED.profileAvatar} style={{width:40,height:40,borderRadius:20}}/></Pressable>
    </View>
    <View style={s.strip}>
      <Animated.View pointerEvents="none" style={[s.pill,{width:slot,transform:[{translateX}]}]}/>
      {labels.map((label,i)=><Pressable accessibilityRole="tab" accessibilityState={{selected:index===i}} key={label} style={s.tab}
        onPress={()=>{if(i===2)setOpened(undefined);select(i)}}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[s.label,index===i && s.active]}>{label}</Text>
      </Pressable>)}
    </View>
    <Animated.ScrollView ref={scroll} horizontal pagingEnabled directionalLockEnabled
      showsHorizontalScrollIndicator={false} style={{flex:1}} scrollEventThrottle={16} bounces={false}
      keyboardShouldPersistTaps="handled" onScrollBeginDrag={()=>{requested.current=null;Keyboard.dismiss()}}
      onScroll={Animated.event([{nativeEvent:{contentOffset:{x}}}],{useNativeDriver:true})}
      onMomentumScrollEnd={e=>{
        const i=Math.min(3,Math.max(0,Math.round(e.nativeEvent.contentOffset.x/width)));
        if(requested.current!==null && requested.current!==i)return;
        requested.current=null;current.current=i;setIndex(i);
      }}>
      <View style={{width}}><HomeFeed openPlaylist={showPlaylist}/></View>
      {(["downloads","playlists","favorites"] as const).map((tab,i)=>
        <View key={tab} style={{width}}>
          {tab==="playlists" ? <PlaylistPage active={index===2} playlistId={opened} openPlaylist={setOpened}/> : <LibraryPage tab={tab} playlistId={undefined} openPlaylist={setOpened}/>}
        </View>)}
    </Animated.ScrollView>
  </SafeAreaView>;
}
const s=StyleSheet.create({
  root:{flex:1,backgroundColor:colors.surface},
  glow:{position:"absolute",top:0,left:0,right:0,height:205},
  header:{flexDirection:"row",alignItems:"center",paddingHorizontal:16,paddingTop:9,paddingBottom:12,gap:6},
  greeting:{...typography.displayLgMobile,flex:1,color:colors.onSurface},
  action:{width:44,height:44,borderRadius:22,alignItems:"center",justifyContent:"center",backgroundColor:colors.surfaceContainer},
  strip:{marginHorizontal:12,marginBottom:6,flexDirection:"row",backgroundColor:colors.surfaceContainer,borderRadius:24,height:46},
  pill:{position:"absolute",left:0,top:2,bottom:2,borderRadius:22,backgroundColor:colors.primaryContainer},
  tab:{flex:1,alignItems:"center",justifyContent:"center",paddingHorizontal:4},
  label:{fontSize:14,fontWeight:"600",color:colors.onSurfaceVariant},
  active:{color:colors.onPrimaryContainer,fontWeight:"700"},
});
