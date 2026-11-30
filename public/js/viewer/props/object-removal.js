/** Coordinates active-object retirement; template/resource ownership stays in the library. */
export function createObjectRemoval({ library, active, instances, isConsumable,
  meal, pool, attachments, physics, notify }) {
  function remove(key) {
    library.retire(key);
    const ending = meal.ending();
    const cancelMeal = isConsumable(key) && meal.active(key) && !ending;
    const id = active.get(key);
    if (!id) {
      if (cancelMeal) meal.cancel();
      return;
    }
    const object = instances.get(id);
    if (!object) {
      active.delete(key);
      if (cancelMeal) meal.cancel();
      notify(key);
      return;
    }
    // Pool release may already restore the volleyball as the active object.
    // Snapshot ownership first, so removing another hidden snack cannot stop it.
    const ownedPhysics = physics.current() === object;
    if (isConsumable(key) && pool.release(key, object)) {
      if (cancelMeal) meal.cancel();
      else if (ending && meal.matches(key)) physics.release(object);
      active.delete(key);
      if (ownedPhysics) physics.resetMotion();
      notify(key);
      return;
    }

    library.release(object);
    instances.delete(id);
    active.delete(key);
    if (key === 'phone') attachments.phone();
    if (key === 'toy-cat-plush' || key === 'plushie') attachments.plush();

    const current = physics.current();
    if (current?.name === id) {
      if (key === 'beach-ball') {
        physics.clearVolley();
      } else if (isConsumable(key)) {
        physics.release(current);
        if (meal.active(key) && !meal.ending()) meal.cancel();
      } else {
        physics.clear();
      }
      physics.resetMotion();
    }
    // Meal/throw cleanup is local; the hub still needs to enable respawning.
    notify(key);
  }

  return { remove };
}
