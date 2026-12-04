(()=>{const loops=new Map();globalThis.CP={shouldStopExecution(id){const now=performance.now();let state=loops.get(id);if(!state){state={start:now,count:0};loops.set(id,state)}if(++state.count>1000000||now-state.start>250)throw new Error('LOOP_TIME_LIMIT_EXCEEDED');return false},exitedLoop(id){loops.delete(id)}}})();

// https://www.youtube.com/watch?v=0l2HOznfl3w

class Vector {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }
  /////////////////////////////////////////////////////////
  setX(value) {
    this.x = value;
  }
  getX() {
    return this.x;
  }
  setY(value) {
    this.y = value;
  }
  getY() {
    return this.y;
  }
  /////////////////////////////////////////////////////////
  setAngle(angle) {
    let length = this.getLength();
    this.x = Math.cos(angle) * length;
    this.y = Math.sin(angle) * length;
  }
  getAngle() {
    return Math.atan2(this.y, this.x);
  }
  setLength(length) {
    let angle = this.getAngle();
    this.x = Math.cos(angle) * length;
    this.y = Math.sin(angle) * length;
  }
  getLength() {
    return Math.hypot(this.y, this.x);
  }
  /////////////////////////////////////////////////////////
  add(v2) {
    return new Vector(this.x + v2.getX(), this.y + v2.getY());
  }
  subtract(v2) {
    return new Vector(this.x - v2.getX(), this.y - v2.getY());
  }
  multiply(val) {
    return new Vector(this.x * val, this.y * val);
  }
  divide(val) {
    return new Vector(this.x / val, this.y / val);
  }
  /////////////////////////////////////////////////////////
  addTo(v2) {
    this.x += v2.getX();
    this.y += v2.getY();
  }
  subtractFrom(v2) {
    this.x -= v2.getX();
    this.y -= v2.getY();
  }
  multiplyBy(val) {
    this.x *= val;
    this.y *= val;
  }
  divideBy(val) {
    this.x /= val;
    this.y /= val;
  }}


///////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////

class Particle {
  constructor(x, y, speed, direction, gravity, radius) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(direction) * speed;
    this.vy = Math.sin(direction) * speed;
    this.mass = 1;
    this.radius = radius || 0;
    this.bounce = -1;
    this.friction = 1;
    this.gravity = gravity || 0;
    this.springs = [];
    this.gravitations = [];
  }
  getSpeed() {
    return Math.hypot(this.vx, this.vy);
  }
  setSpeed(speed) {
    let heading = this.getHeading();
    this.vx = Math.cos(heading) * speed;
    this.vy = Math.sin(heading) * speed;
  }
  getHeading() {
    return Math.atan2(this.vy, this.vx);
  }
  setHeading(heading) {
    let speed = this.getSpeed();
    this.vx = Math.cos(heading) * speed;
    this.vy = Math.sin(heading) * speed;
  }
  accelerate(ax, ay) {
    this.vx += ax;
    this.vy += ay;
  }
  update() {
    this.handleSprings();
    this.handleGravitations();
    this.vx *= this.friction;
    this.vy *= this.friction;
    this.vy += this.gravity;
    this.x += this.vx;
    this.y += this.vy;
  }
  angleTo(p2) {
    return Math.atan2(p2.y - this.y, p2.x - this.x);
  }
  distanceTo(p2) {
    return Math.hypot(p2.x - this.x, p2.y - this.y);
  }

  gravitateTo(p2) {
    let dx = p2.x - this.x,
    dy = p2.y - this.y,
    distSQ = dx * dx + dy * dy,
    dist = Math.sqrt(distSQ),
    force = p2.mass / distSQ,
    ax = dx / dist * force,
    ay = dy / dist * force;

    this.vx += ax;
    this.vy += ay;
  }

  addGravitation(p) {
    this.removeGravitation(p);
    this.gravitations.push(p);
  }

  removeGravitation(p) {
    for (let i = 0; i < this.gravitations.length; i++) {if (window.CP.shouldStopExecution(0)) break;
      if (p === this.gravitations[i]) {
        this.gravitations.splice(i, 1);
        return;
      }
    }window.CP.exitedLoop(0);
  }
  handleGravitations() {
    for (let i = 0; i < this.gravitations.length; i++) {if (window.CP.shouldStopExecution(1)) break;
      this.gravitateTo(this.gravitations[i]);
    }window.CP.exitedLoop(1);
  }

  springTo(point, k, length) {
    let dx = point.x - this.x,
    dy = point.y - this.y,
    distSQ = dx * dx + dy * dy,
    dist = Math.sqrt(distSQ),
    force = (dist - length || 0) * k;
    this.vx = dx / dist * force;
    this.vy = dy / dist * force;
  }

  addSpring(point, k, length) {
    this.removeSpring(point);
    this.springs.push({
      point, k, length: length || 0 });

  }

  removeSpring(point) {
    for (let i = 0; i < this.springs.length; i++) {if (window.CP.shouldStopExecution(2)) break;
      if (point === this.springs[i].point) {
        this.springs.splice(i, 1);
        return;
      }
    }window.CP.exitedLoop(2);
  }

  handleSprings() {
    for (let i = 0; i < this.springs.length; i++) {if (window.CP.shouldStopExecution(3)) break;
      let spring = this.springs[i];
      this.springTo(spring.point, spring.k, spring.length);
    }window.CP.exitedLoop(3);
  }}


///////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////

// Normalization

function norm(value, min, max) {
  return (value - min) / (max - min);
}


// Linear Interpolation

function lerp(norm, min, max) {
  return (max - min) * norm + min;
}


// Map

function map(value, sourceMin, sourceMax, destMin, destMax) {
  return lerp(norm(value, sourceMin, sourceMax), destMin, destMax);
}


// Clamp

function clamp(value, min, max) {
  return Math.min(Math.max(value, Math.min(min, max)), Math.max(min, max));
}


// Calculate Distance

function distance(p1, p2) {
  return Math.hypot(p1.x - p2.x, p1.y - p2.y);
}

function distanceXY(x0, y0, x1, y1) {
  return Math.hypot(x1 - x0, y1 - y0);
}


// Collisions

function circleCollision(c0, c1) {
  return distance(c0, c1) <= c0.radius + c1.radius;
}

function pointInCircle(x, y, circle) {
  return distanceXY(x, y, circle.x, circle.y) < circle.radius;
}

function pointInRect(x, y, rect) {
  return inRange(x, rect.x, rect.x + rect.width) && inRange(y, rect.y, rect.y + rect.height);
}

function inRange(value, min, max) {
  return value >= Math.min(min, max) && value <= Math.max(min, max);
}

function rangeIntersect(min0, max0, min1, max1) {
  return Math.max(min0, max0) >= Math.min(min1, max1) && Math.min(min0, max0) <= Math.max(min1, max1);
}

function rectIntersect(r0, r1) {
  return rangeIntersect(r0.x, r0.x + r0.width, r1.x, r1.x + r1.width) && rangeIntersect(r0.y, r0.y + r0.height, r1.y, r1.y + r1.height);
}


// Random Numbers

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function randInt(min, max) {
  return ~~(min + Math.random() * (max - min + 1));
}

function randDist(min, max, iterations) {
  let total = 0;
  for (let i = 0; i < iterations; i++) {if (window.CP.shouldStopExecution(4)) break;
    total += rand(min, max);
  }window.CP.exitedLoop(4);
  return total / iterations;
}


// Angles

function degToRad(deg) {
  return deg / 180 * Math.PI;
}

function radToDeg(rad) {
  return rad * 180 / Math.PI;
}


// Rounding

function roundToPlaces(val, places) {
  let mult = Math.pow(10, places);
  return Math.round(val * mult) / mult;
}

function roundNearest(val, near) {
  return Math.round(val / near) * near;
}


// Bezier Curves

function quadraticBezier(p0, p1, p2, t, pFinal) {
  pFinal = pFinal || {};
  pFinal.x = Math.pow(1 - t, 2) * p0.x + (1 - t) * 2 * t * p1.x + t * t * p2.x;
  pFinal.y = Math.pow(1 - t, 2) * p0.y + (1 - t) * 2 * t * p1.y + t * t * p2.y;
  return pFinal;
}

function cubicBezier(p0, p1, p2, p3, t, pFinal) {
  pFinal = pFinal || {};
  pFinal.x = Math.pow(1 - t, 3) * p0.x + Math.pow(1 - t, 2) * 3 * t * p1.x + (1 - t) * 3 * t * t * p2.x + t * t * t * p3.x;
  pFinal.y = Math.pow(1 - t, 3) * p0.y + Math.pow(1 - t, 2) * 3 * t * p1.y + (1 - t) * 3 * t * t * p2.y + t * t * t * p3.y;
  return pFinal;
}

function multiCurve(arrPoints, context) {
  let p0, p1, midx, midy;
  ctx.moveTo(arrPoints[0].x, arrPoints[0].y);

  for (let i = 1; i < arrPoints.length - 2; i++) {if (window.CP.shouldStopExecution(5)) break;
    p0 = arrPoints[i];
    p1 = arrPoints[i + 1];
    midx = (p0.x + p1.x) / 2;
    midy = (p0.y + p1.y) / 2;
    ctx.quadraticCurveTo(p0.x, p0.y, midx, midy);
  }window.CP.exitedLoop(5);

  p0 = arrPoints[arrPoints.length - 2];
  p1 = arrPoints[arrPoints.length - 1];
  ctx.quadraticCurveTo(p0.x, p0.y, p1.x, p1.y);
}

///////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////
//# sourceURL=pen.js
  