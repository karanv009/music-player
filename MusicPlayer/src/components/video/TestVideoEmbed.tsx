import YoutubePlayer from "react-native-youtube-iframe";

export interface TestVideoEmbedProps {
  width: number;
  height: number;
  videoId: string;
  onReady: () => void;
  onChangeState: (state: string) => void;
  onError: (error: string) => void;
}

export default function TestVideoEmbed(props: TestVideoEmbedProps) {
  return <YoutubePlayer {...props} play={false} />;
}
