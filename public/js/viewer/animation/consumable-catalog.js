import { createReachPoses } from "./reach.js";
import { createBurgerPoses } from "./consume-burger.js";
import { createCoffeePoses } from "./consume-coffee.js";
import { createWaterPoses } from "./consume-water.js";

/** One scene's authored reach/meal clips and their pose-layer identities.
 * Pose factories keep VRM convention reads lazy. Approach and playback share
 * the reach clip, while separate catalogs receive independent clip clocks.
 */
export function createConsumablePoseCatalog({
  getVrmFactor,
  hide,
  show,
  throwItem,
}) {
  const reach = createReachPoses({ getVrmFactor });
  const burger = createBurgerPoses({
    getVrmFactor,
    hideActiveConsumableDuringConsume: hide,
  });
  const coffee = createCoffeePoses({
    getVrmFactor,
    throwActiveConsumable: throwItem,
    hideActiveConsumableDuringConsume: hide,
  });
  const water = createWaterPoses({
    getVrmFactor,
    showActiveConsumableDuringConsume: show,
    throwActiveConsumable: throwItem,
    hideActiveConsumableDuringConsume: hide,
  });

  return {
    reach: {
      clip: reach.EXTENDING_ARMS_CLIP,
      poses: reach.EXTENDING_ARMS_POSES,
      animationId: 29,
    },
    sequences: {
      burger: {
        main: {
          clip: burger.CONSUME_BURGER_CLIP,
          poses: burger.CONSUME_BURGER_POSES,
          animationId: 26,
        },
        ending: {
          clip: burger.CONSUME_BURGER_END_CLIP,
          poses: burger.CONSUME_BURGER_END_POSES,
          animationId: 31,
        },
      },
      water: {
        main: {
          clip: water.CONSUME_WATER_CLIP,
          poses: water.CONSUME_WATER_POSES,
          animationId: 27,
        },
        ending: {
          clip: water.CONSUME_WATER_END_CLIP,
          poses: water.CONSUME_WATER_END_POSES,
          animationId: 32,
        },
      },
      coffee: {
        main: {
          clip: coffee.CONSUME_COFFEE_CLIP,
          poses: coffee.CONSUME_COFFEE_POSES,
          animationId: 28,
        },
        ending: {
          clip: coffee.CONSUME_COFFEE_END_CLIP,
          poses: coffee.CONSUME_COFFEE_END_POSES,
          animationId: 33,
        },
      },
    },
  };
}
