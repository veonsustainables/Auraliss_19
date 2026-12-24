import type { Object3D } from 'three';

/** What nobody sees needs no place: while it is hidden, neither it nor anything inside it is worked out for the frame. */
export function rests<T extends Object3D>(thing: T): T {
  const place = thing.updateMatrixWorld;
  thing.updateMatrixWorld = function (force) { if (this.visible) place.call(this, force); };
  return thing;
}
