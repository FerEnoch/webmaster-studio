// This pinned Three.js release is JS-only in the app. Keep the declaration
// exception at its lazy adapter boundary (public viewer types do not use it).
// @ts-expect-error three@0.187.0 ships no declarations in this workspace.
import * as THREE from 'three';
export { THREE };
