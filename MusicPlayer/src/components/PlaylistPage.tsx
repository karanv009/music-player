// Playlist browser v2 - stable keys and memoized selection
import React, {useMemo, useState} from "react";
import {Alert, BackHandler, FlatList, Image, Modal, Pressable, StyleSheet as S, Text, TextInput, View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {Ionicons} from "@expo/vector-icons";
import {useFocusEffect} from "expo-router";
import {useLibrary} from "@/context/LibraryContext";
import {useLibraryCommands} from "@/context/PlayerContext";
import type {Track} from "@/data/home";

const pink="#ffb3be";
function icon(name:React.ComponentProps<typeof Ionicons>["name"],size=24,color=pink){
  return <Ionicons name={name} size={size} color={color}/>;
}
function art(t:Track|undefined,size:number){
  const shape={width:size,height:size,borderRadius:Math.round(size*.21),backgroundColor:"#352328" };
  return t?.artwork ? <Image source={t.artwork} style={shape}/> :
    <View style={[shape,s.center]}>{icon("musical-notes",size*.44)}</View>;
}
const label=(n:number)=>n+" song"+(n===1?"":"s");
type Props={active:boolean;playlistId?:string|null;openPlaylist:(v?:string)=>void};
const PlaylistPage = React.memo(function PlaylistPage({active,playlistId,openPlaylist}:Props){
  const lib=useLibrary();
  const {playTrack}=useLibraryCommands();
  const p=lib.playlists.find(x=>x.id===playlistId);
  const [dialog,setDialog]=useState<"new"|"rename"|null>(null);
  const [name,setName]=useState("");
  const [picking,setPicking]=useState(false);
  const [order,setOrder]=useState(0);
  const saving=React.useRef(false);
  const closePicker=React.useCallback(()=>setPicking(false),[]);
  const append=lib.appendPlaylistSongs;
  const playlistKey=p?.id;
  const addPicked=React.useCallback((items:Track[])=>{
    if(!playlistKey)return;
    append(playlistKey,items);
    setOrder(0);
    setPicking(false);
  },[playlistKey,append]);
  const byId=useMemo(()=>new Map(lib.downloads.map(t=>[t.id,t] as const)),[lib.downloads]);
  const resolve=(t:Track)=>byId.get(t.id)??t;
  const songs=useMemo(()=>{
    const items:Track[]=p?.tracks.map(t=>byId.get(t.id)??t)??[];
    if(order===1) items.sort((a,b)=>a.title.localeCompare(b.title));
    if(order===2) items.reverse();
    return items;
  },[p,byId,order]);
  function open(id?:string){setOrder(0);setPicking(false);openPlaylist(id)}
  useFocusEffect(React.useCallback(()=>{
    if(!active||!p)return;
    const sub=BackHandler.addEventListener("hardwareBackPress",()=>{openPlaylist();return true});
    return ()=>sub.remove();
  },[active,p?.id,openPlaylist]));
  function edit(){
    if(!p&&lib.playlists.length>=100)return Alert.alert("Playlist limit reached");
    saving.current=false;setName(p?.name??"");setDialog(p?"rename":"new");
  }
  function save(){
    if(!name.trim()||saving.current)return;
    saving.current=true;
    if(dialog==="new"){
      const id=lib.createPlaylist(name.trim());
      if(!id){saving.current=false;return;}
      open(id);setPicking(true);
    }else if(p) lib.renamePlaylist(p.id,name.trim());
    setDialog(null);
  }
  function play(shuffle:boolean){
    const q=songs.slice();
    if(shuffle)for(let i=q.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]];
    }
    if(q.length)playTrack(q[0],q);
  }
  function menu(){
    if(!p)return;
    Alert.alert(p.name,undefined,[{text:"Rename",onPress:edit},{text:"Delete playlist",style:"destructive",onPress:()=>
      Alert.alert("Delete playlist?","Your audio files will stay on your phone.",[{text:"Cancel"},{text:"Delete",style:"destructive",onPress:()=>{lib.deletePlaylist(p.id);open()}}])},{text:"Cancel",style:"cancel"}]);
  }
  return <View style={{flex:1}}>
    {lib.storageError&&<Text style={s.note}>Library storage error. Changes may not persist.</Text>}
    {!p?<FlatList data={lib.playlists} initialNumToRender={7} maxToRenderPerBatch={4} windowSize={5} keyExtractor={x=>x.id} contentContainerStyle={s.pad}
      ListHeaderComponent={<Pressable onPress={edit} style={[s.card,s.center,{minHeight:104}]}>{icon("add",32)}<Text style={s.title}>New playlist</Text></Pressable>}
      renderItem={({item:x})=><Pressable onPress={()=>open(x.id)} style={[s.card,s.row]}>
        {art(x.tracks.length?resolve(x.tracks[0]):undefined,84)}
        <View style={s.col}><View style={s.row}><Text numberOfLines={1} style={[s.title,{flex:1}]}>{x.name}</Text><Text style={s.note}>{x.tracks.length}</Text></View>
        {x.tracks.slice(0,2).map(t=><Text key={t.id} numberOfLines={1} style={s.note}>♫  {t.title}</Text>)}
        {!x.tracks.length&&<Text style={s.note}>Add songs</Text>}</View>
      </Pressable>}/>:<>
      <View style={[s.row,{paddingHorizontal:14}]}>
        <Pressable accessibilityLabel="Back to playlists" style={s.tap} onPress={()=>open()}>{icon("chevron-back")}</Pressable>
        <Text numberOfLines={1} style={[s.title,{flex:1}]}>{p.name}</Text>
        <Pressable accessibilityLabel="Sort songs" style={s.tap} onPress={()=>Alert.alert("Sort songs",undefined,["Playlist order","Title","Newest first"].map((text,i)=>({text,onPress:()=>setOrder(i)})),{cancelable:true})}>{icon("list")}</Pressable>
        <Pressable accessibilityLabel="Playlist options" style={s.tap} onPress={menu}>{icon("ellipsis-vertical")}</Pressable>
      </View>
      <FlatList key={"playlist-tracks:"+p.id} initialNumToRender={8} maxToRenderPerBatch={5} windowSize={5} data={songs} keyExtractor={t=>t.id} contentContainerStyle={s.pad}
        ListHeaderComponent={<View style={[s.center,{gap:9,paddingBottom:16}]}>
          {art(p.tracks.length?resolve(p.tracks[0]):undefined,155)}
          <Pressable onPress={edit} style={s.row}><Text numberOfLines={2} style={[s.title,{fontSize:23,flexShrink:1}]}>{p.name}</Text>{icon("pencil",18)}</Pressable>
          <Text style={s.note}>{label(songs.length)}</Text>
          {!!songs.length&&<View style={[s.row,{marginTop:10}]}>
            {["Play","Shuffle"].map((x,i)=><Pressable key={x} style={s.pill} onPress={()=>play(i===1)}>{icon(i?"shuffle":"play")}<Text style={s.title}>{x}</Text></Pressable>)}
          </View>}
        </View>}
        renderItem={({item:t})=><View style={s.row}><Pressable style={[s.song,{flex:1}]} onPress={()=>playTrack(t,songs)}>{art(t,56)}<Info t={t}/></Pressable>
          <Pressable style={s.tap} accessibilityLabel="Song options" onPress={()=>Alert.alert(t.title,undefined,[{text:"Remove from playlist",onPress:()=>lib.removeFromPlaylist(p.id,t.id)},{text:"Cancel",style:"cancel"}])}>{icon("ellipsis-vertical",20)}</Pressable></View>}
        ListFooterComponent={<Pressable style={s.song} onPress={()=>setPicking(true)}><View style={[s.center,{width:56,height:56,borderRadius:13,backgroundColor:"#292729"}]}>{icon("add")}</View><Text style={s.title}>Add songs</Text></Pressable>}/>
      {picking&&<Picker key={"playlist-picker:"+p.id} tracks={lib.downloads} existing={p.tracks} close={closePicker} add={addPicked}/>}
    </>}
    <Modal visible={!!dialog} transparent onRequestClose={()=>setDialog(null)}>
      <View style={[s.center,{flex:1,backgroundColor:"#000a",padding:28}]}>
        <View style={[s.card,{width:"100%",maxWidth:420,padding:22,gap:15}]}>
          <Text style={s.title}>{dialog==="new"?"New playlist":"Rename playlist"}</Text>
          <TextInput autoFocus value={name} maxLength={80} onChangeText={setName} placeholder="Playlist name" placeholderTextColor="#aaa" style={s.input} onSubmitEditing={save}/>
          <Text style={[s.note,{textAlign:"right"}]}>{name.length}/80</Text>
          <View style={[s.row,{justifyContent:"flex-end",gap:26}]}><Pressable onPress={()=>setDialog(null)}><Text style={s.title}>Cancel</Text></Pressable>
          <Pressable disabled={!name.trim()} onPress={save}><Text style={[s.title,{color:name.trim()?pink:"#888"}]}>{dialog==="new"?"Create":"Save"}</Text></Pressable></View>
        </View>
      </View>
    </Modal>
  </View>
});
export default PlaylistPage;
function Info({t}:{t:Track}){return <View style={s.col}><Text style={s.title} numberOfLines={1}>{t.title}</Text><Text style={s.note} numberOfLines={1}>{t.artist} · {t.duration}</Text></View>}
const SelectionRow=React.memo(function SelectionRow({track,checked,onToggle}:{track:Track;checked:boolean;onToggle:(id:string)=>void}){
  return <Pressable accessibilityRole="checkbox" accessibilityState={{checked}} style={s.song} onPress={()=>onToggle(track.id)}>
    {icon(checked?"checkmark-circle":"ellipse-outline",26,checked?pink:"#888")}
    {art(track,55)}<Info t={track}/>
  </Pressable>
});
const trackKey=(t:Track)=>t.id;
const Picker=React.memo(function Picker({tracks,existing,close,add}:{tracks:Track[];existing:Track[];close:()=>void;add:(items:Track[])=>void}){
  const [query,setQuery]=useState("");
  const [search,setSearch]=useState(false);
  // Keep insertion order and read the latest selection even during rapid taps.
  const [selected,setSelected]=useState<ReadonlySet<string>>(()=>new Set<string>());
  const current=React.useRef(selected);
  const submitting=React.useRef(false);
  const limit=Math.max(0,500-existing.length);
  const options=useMemo(()=>{
    const m=new Map(tracks.map(t=>[t.id,t] as const));
    existing.forEach(t=>m.delete(t.id));return m;
  },[tracks,existing]);
  const indexed=useMemo(()=>Array.from(options.values(),track=>({track,text:(track.title+" "+track.artist).toLowerCase()})),[options]);
  const shown=useMemo(()=>{
    const q=query.trim().toLowerCase();
    return indexed.filter(x=>!q||x.text.includes(q)).map(x=>x.track);
  },[indexed,query]);
  const picked=useMemo(()=>Array.from(selected).filter(id=>options.has(id)),[selected,options]);
  const all=shown.length>0&&shown.every(t=>selected.has(t.id));
  const toggle=React.useCallback((id:string)=>{
    if(submitting.current||!options.has(id))return;
    const next=new Set(Array.from(current.current).filter(key=>options.has(key)));
    if(next.has(id))next.delete(id);
    else if(next.size>=limit){Alert.alert("500 songs maximum");return}
    else next.add(id);
    current.current=next;setSelected(next);
  },[options,limit]);
  const toggleAll=React.useCallback(()=>{
    if(submitting.current)return;
    const next=new Set(Array.from(current.current).filter(id=>options.has(id)));
    if(shown.every(t=>next.has(t.id)))shown.forEach(t=>next.delete(t.id));
    else {
      shown.forEach(t=>next.add(t.id));
      if(next.size>limit){Alert.alert("500 songs maximum","You have room for "+limit+" more songs. Your selection was kept.");return}
    }
    current.current=next;setSelected(next);
  },[shown,options,limit]);
  const renderItem=React.useCallback(({item}:{item:Track})=>
    <SelectionRow track={item} checked={selected.has(item.id)} onToggle={toggle}/>,[selected,toggle]);
  const submit=React.useCallback(()=>{
    if(submitting.current)return;
    const items=Array.from(current.current).flatMap(id=>{const t=options.get(id);return t?[t]:[]}).slice(0,limit);
    if(!items.length)return;
    submitting.current=true;
    add(items);
  },[options,limit,add]);
  return <Modal visible onRequestClose={close} animationType="slide">
    <SafeAreaView style={{flex:1,backgroundColor:"#101010",paddingHorizontal:15}}>
      <View style={[s.row,{height:60}]}>
        <Pressable accessibilityLabel="Back" style={s.tap} onPress={close}>{icon("chevron-back")}</Pressable>
        {search?<TextInput style={[s.input,{flex:1}]} autoFocus placeholder="Search songs or artists" placeholderTextColor="#aaa" value={query} onChangeText={setQuery}/>:<Text style={[s.title,{flex:1,fontSize:21}]}>Add songs</Text>}
        <Pressable style={s.tap} accessibilityLabel="Toggle search" onPress={()=>{setSearch(v=>!v);setQuery("")}}>{icon(search?"close":"search")}</Pressable>
      </View>
      <FlatList data={shown} keyExtractor={trackKey} extraData={selected} keyboardShouldPersistTaps="handled" initialNumToRender={9} maxToRenderPerBatch={5} updateCellsBatchingPeriod={32} windowSize={5}
        ListHeaderComponent={shown.length?<Pressable style={[s.row,{height:52}]} onPress={toggleAll}>{icon(all?"checkmark-circle":"ellipse-outline",26,all?pink:"#888")}<Text style={s.title}>{query?"Select matches":"Select all"}</Text></Pressable>:undefined}
        ListEmptyComponent={<Text style={s.note}>{query?"No matches":tracks.length?"All downloaded songs are already here.":"Add songs to Downloads first."}</Text>}
        renderItem={renderItem}/>
      <Pressable disabled={!picked.length} style={[s.center,{minHeight:54,borderRadius:29,marginVertical:10,backgroundColor:picked.length?"#850021":"#292929"}]} onPress={submit}>
        <Text style={s.title}>{picked.length?"Add ("+picked.length+")":"Add"}</Text>
      </Pressable>
    </SafeAreaView>
  </Modal>
});

const s=S.create({
  center:{alignItems:"center",justifyContent:"center"},
  pad:{paddingHorizontal:15,paddingTop:10,paddingBottom:150},
  row:{flexDirection:"row",alignItems:"center",gap:12},
  col:{flex:1,gap:5},
  card:{padding:12,backgroundColor:"#1e1c1d",borderRadius:21,marginBottom:12,gap:10},
  song:{flexDirection:"row",alignItems:"center",gap:13,minHeight:74,paddingVertical:6},
  title:{color:"#fff",fontSize:18,fontWeight:"700"},
  note:{color:"#d2c7ca",fontSize:14},
  tap:{height:44,width:40,alignItems:"center",justifyContent:"center"},
  pill:{flex:1,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:7,borderRadius:26,minHeight:51,backgroundColor:"#292628"},
  input:{color:"#fff",fontSize:18,borderBottomWidth:1,borderColor:pink,paddingVertical:10}
});
