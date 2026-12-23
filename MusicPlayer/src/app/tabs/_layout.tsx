import { Stack } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MiniPlayer } from "@/components/MiniPlayer";
import { colors } from "@/theme/tokens";
export const unstable_settings = { initialRouteName: "index" };
export default function TabLayout() {
  const insets=useSafeAreaInsets();
  return <View style={{flex:1,backgroundColor:colors.surface}}>
    <Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:colors.surface}}}>
      <Stack.Screen name="index"/>
      <Stack.Screen name="library" options={{animation:"none"}}/>
      <Stack.Screen name="search" options={{headerShown:true,title:"Search",headerTintColor:colors.onSurface,headerStyle:{backgroundColor:colors.surface},headerShadowVisible:false}}/>
    </Stack>
    <View pointerEvents="box-none" style={{position:"absolute",left:0,right:0,bottom:Math.max(6,insets.bottom)}}><MiniPlayer/></View>
  </View>;
}
