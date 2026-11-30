'use client';
// src/engine/generators/index.ts
// Unified generator registry.
// Each generator receives params as Record<string, unknown> and materialOverrides as Record<string, string>.
// Wrapper functions cast the props to each generator's specific type.

import React from 'react';
import type { ComponentType } from 'react';
import { DeskRect }     from './DeskRect';
import { DeskLshape }   from './DeskLshape';
import { ChairErgo }    from './ChairErgo';
import { MonitorFlat }  from './MonitorFlat';
import { MonitorUltra } from './MonitorUltra';
import { LaptopStand }  from './LaptopStand';
import { PcTower }      from './PcTower';
import { DrawerUnit }   from './DrawerUnit';
import { Bookshelf }    from './Bookshelf';
import { WallShelf }    from './WallShelf';
import { LampDesk }     from './LampDesk';
import { LampFloor }    from './LampFloor';

export interface GeneratorProps {
  params: Record<string, unknown>;
  materialOverrides: Record<string, string>;
  lightOn?: boolean;
  onLightCountExceeded?: () => void;
}

// Adapters — cast Record<string,unknown> to each component's typed props
function mkAdapter<P extends { params: object; materialOverrides: object; castShadow?: boolean }>(
  Comp: ComponentType<P>
) {
  return function Adapter({ params, materialOverrides }: GeneratorProps) {
    return React.createElement(Comp, {
      params,
      materialOverrides,
      castShadow: true,
    } as unknown as P);
  };
}

function mkLightAdapter<
  P extends { params: object; materialOverrides: object; lightOn?: boolean; onLightCountExceeded?: () => void }
>(Comp: ComponentType<P>) {
  return function Adapter({ params, materialOverrides, lightOn, onLightCountExceeded }: GeneratorProps) {
    return React.createElement(Comp, {
      params,
      materialOverrides,
      lightOn,
      onLightCountExceeded,
    } as unknown as P);
  };
}

export const GENERATORS: Record<string, ComponentType<GeneratorProps>> = {
  desk_rect:     mkAdapter(DeskRect),
  desk_lshape:   mkAdapter(DeskLshape),
  chair_ergo:    mkAdapter(ChairErgo),
  monitor_flat:  mkAdapter(MonitorFlat),
  monitor_ultra: mkAdapter(MonitorUltra),
  laptop_stand:  mkAdapter(LaptopStand),
  pc_tower:      mkLightAdapter(PcTower),
  drawer_unit:   mkAdapter(DrawerUnit),
  bookshelf:     mkAdapter(Bookshelf),
  wall_shelf:    mkAdapter(WallShelf),
  lamp_desk:     mkLightAdapter(LampDesk),
  lamp_floor:    mkLightAdapter(LampFloor),
};

export {
  DeskRect, DeskLshape, ChairErgo,
  MonitorFlat, MonitorUltra, LaptopStand,
  PcTower, DrawerUnit, Bookshelf,
  WallShelf, LampDesk, LampFloor,
};
