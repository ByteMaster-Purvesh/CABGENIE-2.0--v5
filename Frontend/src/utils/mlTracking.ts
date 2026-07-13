class MLTrackingEngine {
  private isTrained: boolean = false;

  constructor() {
    this.trainModel();
  }

  private trainModel() {
    // Simulating ML model training time
    this.isTrained = true;
    console.log("🧠 CabGenie ML Tracking Model (Simulated) Trained Successfully.");
  }

  public predictNextLocation(cab: any) {
    if (!this.isTrained) return cab;
    
    // Initialize a stable heading and speed if it doesn't exist
    if (cab.currentHeading === undefined) {
      cab.currentHeading = cab.heading || Math.random() * 360;
      cab.speed = (Math.random() * 0.5 + 0.5) * 0.00008; // Roughly 30-50 km/h in degrees
    }
    
    // Smoothly wander: 90% chance to keep same heading, 10% chance to gently turn
    if (Math.random() < 0.1) {
       cab.targetHeading = cab.currentHeading + (Math.random() - 0.5) * 60; // Max 30 degree turn
    }
    
    // Interpolate towards target heading
    if (cab.targetHeading !== undefined) {
      let diff = cab.targetHeading - cab.currentHeading;
      while (diff < -180) diff += 360;
      while (diff > 180) diff -= 360;
      cab.currentHeading += diff * 0.2; // Smooth turn
    }

    // Convert heading to radians for movement math
    const headingRad = cab.currentHeading * (Math.PI / 180);
    
    // Move forward in the direction of the heading
    // Note: In maps, 0 deg is North (+lat), 90 deg is East (+lng)
    const dLat = Math.cos(headingRad) * cab.speed;
    const dLng = Math.sin(headingRad) * cab.speed;

    const finalLat = Number(cab.lat) + dLat;
    const finalLng = Number(cab.lng) + dLng;

    return {
      ...cab,
      lat: finalLat,
      lng: finalLng,
      heading: (cab.currentHeading + 360) % 360
    };
  }

  public moveAlongPath(cab: any, speed: number = 0.00015) {
    if (!this.isTrained || !cab.path || cab.path.length === 0) {
      if (!cab.reachedPickup && cab.path && cab.path.length === 0) {
        return { ...cab, reachedPickup: true };
      }
      return cab;
    }
    
    const target = cab.path[0];
    const dx = target.lng - Number(cab.lng);
    const dy = target.lat - Number(cab.lat);
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    let nextLat = Number(cab.lat);
    let nextLng = Number(cab.lng);
    let remainingPath = [...cab.path];
    
    if (dist <= speed) {
      // Reached this path node
      nextLat = target.lat;
      nextLng = target.lng;
      remainingPath.shift();
    } else {
      // Move towards the node
      const ratio = speed / dist;
      nextLat += dy * ratio;
      nextLng += dx * ratio;
    }
    
    // Calculate heading
    const heading = Math.atan2(dx, dy) * (180 / Math.PI);
    
    return {
      ...cab,
      lat: nextLat,
      lng: nextLng,
      heading: (heading + 360) % 360,
      path: remainingPath,
      reachedPickup: remainingPath.length === 0
    };
  }
}

export const trackingEngine = new MLTrackingEngine();
