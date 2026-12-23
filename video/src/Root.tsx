import { Composition } from "remotion";
import { Aniversario } from "./Aniversario";

export const Root = () => (
  <Composition id="Aniversario" component={Aniversario} durationInFrames={360} fps={30} width={1080} height={1920} />
);
