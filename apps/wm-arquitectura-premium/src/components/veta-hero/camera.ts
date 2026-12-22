import * as T from "three";
import { width, depth, roomById, type State } from "./model";

export function poseFor(s: State) {
  const top = s.view==="top", front = s.view==="front", exploded = s.view==="exploded";
  const open = s.view==="open" || s.view==="cut";
  const selected = roomById(s.room);
  const focus = s.focus && !exploded && !top && !front;
  const terrace = focus && s.room==="patio" && s.stage===3;
  return {
    azimuth: top || front ? 0 : exploded ? -.69 : terrace ? -.29 : focus ? (s.room==="dormitorio"?-.75:-.32) : [-.58,-.68,-.42,-.53][s.stage],
    altitude: top ? Math.PI/2 : front ? .106 : exploded ? .41 : terrace ? .555 : focus ? .95 : open ? .86 : [.86,.36,.68,.415][s.stage],
    x: focus ? T.MathUtils.lerp(width/2,selected.cx,.21) : width/2,
    y: exploded ? 5.65 : top ? 0 : s.stage===0 ? .72 : 1.25,
    z: focus ? T.MathUtils.lerp(depth/2,selected.cz,.17) : depth/2,
    zoom: top || front ? .9 : focus ? 1.015 : 1,
  };
}

export function frameCamera(camera: T.OrthographicCamera, pose: ReturnType<typeof poseFor>, frame: DOMRect, space: DOMRect, expansion: number) {
  const { azimuth, altitude, x, y, z, zoom } = pose;
  const a = Math.abs(Math.sin(azimuth)), b = Math.abs(Math.cos(azimuth));
  const w = (width+3.6)*b + (depth+2.9)*a;
  const h = ((width+3.6)*a + (depth+2.9)*b)*Math.sin(altitude) + (4.45+8.7*expansion)*Math.cos(altitude);
  const unit = Math.max(.1,Math.min(space.width/(w*1.085),space.height/h)*zoom);
  const cx = (space.left-frame.left+space.width/2)/unit;
  const cy = (space.top-frame.top+space.height/2)/unit;
  camera.left = -cx;
  camera.right = frame.width/unit-cx;
  camera.top = cy;
  camera.bottom = cy-frame.height/unit;
  camera.position.setFromSphericalCoords(44, Math.max(.0001,Math.PI/2-altitude),azimuth)
    .add(new T.Vector3(x,y,z));
  camera.lookAt(x,y,z);
  camera.updateProjectionMatrix();
}
