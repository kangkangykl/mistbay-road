/* MISTBAY • twin-axle handling for the closed-course game.
 * World: Y up, forward -Z, yaw and steering +left. Track d and actor.lateralSpeed +right.
 * SI units; the integrator below uses signed forward u and LEFT v in the body frame. */
(function (root) {
  'use strict';
  const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const finite = (x, fallback = 0) => Number.isFinite(x) ? x : fallback;
  const unit = x => clamp(x, 0, 1);
  const blend = (x, goal, dt, tau) => x + (goal - x) * (-Math.expm1(-dt / tau));
  const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
  function smooth(x) { x = unit(x); return x*x*(3-2*x); }
  const setup = Object.freeze({
    step: 1/120, halfWidth: 6, edge: 6.7, wheelbase: 2.68, frontArm: 1.21,
    grip: 12.35, brake: 11.75, handbrake: 5.65, reverseDelay: .44,
    maxSpeed: 69, maxReverse: 10.5, idleRPM: 900, redline: 7500,
    shiftAt: Object.freeze([0, 16.4, 26, 36.4, 47.3, 58.4, 70.5])
  });
  // Model choice belongs to the actor, so restarting or changing circuits cannot
  // leak one car's transmission or handling into another. Forces are per unit mass;
  // inertia is the squared yaw radius of gyration. These are fictional game tunes.
  const base = Object.freeze({ ...setup, id:'r6', electric:false,
    inertia:1.52, frontStiff:58, rearStiff:68, transfer:.011,
    steerTime:1, steerLock:1, maxDrive:7.08, powerLimit:219, driveRise:.083,
    response:.038, linearDrag:.009, airDrag:.00067, regen:0, contactLength:4.28,
    contactWidth:1.88, bodyRoll:.041, bodyPitch:.0022 });
  const profiles = Object.freeze({
    r6:base,
    // Longer, heavier saloon. High launch thrust, single reduction gear, pronounced
    // lift-off regeneration, slower steering response and longer emergency stops.
    ev:Object.freeze({ ...base, id:'ev', electric:true, wheelbase:3.0, frontArm:1.48,
      inertia:2.09, frontStiff:55, rearStiff:68, transfer:.0095, grip:11.95,
      brake:10.15, handbrake:5.25, steerTime:1.12, steerLock:1.08, response:.06,
      maxDrive:9.12, powerLimit:235, driveRise:.036, maxSpeed:65,
      linearDrag:.012, airDrag:.00078, regen:1.28, contactLength:5.07, contactWidth:1.99,
      bodyRoll:.039, bodyPitch:.0020 }),
    // Shorter, lighter two-seater. Sharp turn-in and brakes, less straight-line pull.
    rs:Object.freeze({ ...base, id:'rs', wheelbase:2.425, frontArm:1.146,
      inertia:1.23, frontStiff:60, rearStiff:68, transfer:.0105, grip:12.85,
      brake:12.3, handbrake:5.87, steerTime:.84, steerLock:.956, response:.032,
      maxDrive:6.36, powerLimit:185, driveRise:.068, maxSpeed:63,
      linearDrag:.008, airDrag:.000695, contactLength:4.07, contactWidth:1.86,
      bodyRoll:.035, bodyPitch:.0021, shiftAt:Object.freeze([0,14.8,23.5,32.6,42,52,62.8]) }),
    // Light, central mass. Open two-seater: predictable lift-off, quick yaw response,
    // narrow gear spacing. The traction limit is deliberately below the rear-engined GT.
    c2:Object.freeze({ ...base, id:'c2', wheelbase:2.568, frontArm:1.34,
      inertia:1.29, frontStiff:62.5, rearStiff:73, transfer:.0107, grip:12.72,
      brake:12.01, handbrake:5.64, steerTime:.88, steerLock:.979, response:.033,
      maxDrive:6.77, powerLimit:204, driveRise:.065, maxSpeed:65.4,
      linearDrag:.0098, airDrag:.000735, contactLength:4.32, contactWidth:1.87,
      bodyRoll:.038, bodyPitch:.0023, shiftAt:Object.freeze([0,15,24,34,44,54.7,65.6]) }),
    // Rear bias and a fixed wing increasing grip as the car gathers speed.
    gt9:Object.freeze({ ...base, id:'gt9', wheelbase:2.668, frontArm:1.511,
      inertia:1.62, frontStiff:59, rearStiff:82, transfer:.009, grip:12.35, aeroGain:1.34,
      brake:12.35, handbrake:5.15, steerTime:.97, steerLock:1.012, response:.038,
      maxDrive:7.66, powerLimit:250, driveRise:.09, maxSpeed:73,
      linearDrag:.0104, airDrag:.000654, contactLength:4.46, contactWidth:1.91,
      bodyRoll:.032, bodyPitch:.0018, shiftAt:Object.freeze([0,17.8,27.8,38.3,49.9,61.4,73.1]) }),
    // Long four-door tourer. More inertia to settle on straights, long gears, deeper
    // suspension travel and heavier braking than the two-seat cars.
    t4:Object.freeze({ ...base, id:'t4', wheelbase:2.943, frontArm:1.417,
      inertia:1.99, frontStiff:54.5, rearStiff:69, transfer:.0102, grip:11.84,
      brake:10.87, handbrake:5.31, steerTime:1.11, steerLock:1.067, response:.051,
      maxDrive:7.4, powerLimit:238, driveRise:.108, maxSpeed:70.7,
      linearDrag:.0108, airDrag:.000636, contactLength:4.98, contactWidth:1.96,
      bodyRoll:.045, bodyPitch:.0025, shiftAt:Object.freeze([0,17.7,27.4,38,48.5,59.1,70.9]) }),
    // Seven short ratios and a deliberately mildly understeering high-speed balance.
    mcl:Object.freeze({ ...base,
      id:"mcl", wheelbase:2.677, frontArm:1.509, inertia:1.47, frontStiff:66.8,
      rearStiff:90.6, transfer:0.0091, grip:13.45, aeroGain:1.83, brake:13.44,
      handbrake:5.63, steerTime:0.902, steerLock:1.034, response:0.03, maxDrive:10.22,
      powerLimit:346, driveRise:0.07, maxSpeed:79.8, linearDrag:0.0085, airDrag:0.000498,
      contactLength:4.7, contactWidth:1.96, bodyRoll:0.028, bodyPitch:0.00176, idleRPM:920,
      redline:8500, shiftRPM:8200, launchRPM:2780, maxGear:7, shiftDuration:0.116,
      shiftCutWindow:0.072, shiftCut:0.33, turbo:true, shiftAt:Object.freeze([0,18.9,29.77,41.7,53.75,64.8,73.8,82.6]) }),
    // Heavy hybrid: stronger all-speed thrust, eight ratios and torque fill on shifts.
    rev:Object.freeze({ ...base,
      id:"rev", wheelbase:2.732, frontArm:1.471, inertia:1.59, frontStiff:73,
      rearStiff:87.5, transfer:0.0086, grip:14.11, aeroGain:1.99, brake:14.06,
      handbrake:5.57, steerTime:0.928, steerLock:1.055, response:0.027, maxDrive:11.31,
      powerLimit:399, driveRise:0.052, maxSpeed:83.9, linearDrag:0.0088, airDrag:0.000502,
      contactLength:4.94, contactWidth:2.01, bodyRoll:0.027, bodyPitch:0.00165, idleRPM:980,
      redline:9500, shiftRPM:9250, launchRPM:2910, maxGear:8, shiftDuration:0.098,
      shiftCutWindow:0.054, shiftCut:0.54, hybrid:true, shiftAt:Object.freeze([0,17.5,28.45,36.45,47.4,57.6,66.8,76.55,86.3]) })
  });
  const tune = p => Object.prototype.hasOwnProperty.call(profiles,p.model) ? profiles[p.model] : base;
  function create(track) {
    const C = setup, edge = C.edge;
    function velocity(p) {
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      p.vx = -p.speed*s + p.lateralSpeed*c;
      p.vz = -p.speed*c - p.lateralSpeed*s;
    }
    function reset(p, s = 0, d = 0) {
      const t = track.at(finite(s));
      d = clamp(finite(d), -C.halfWidth, C.halfWidth);
      Object.assign(p, {
        s:t.s, d, x:t.x + d*Math.cos(t.yaw), z:t.z - d*Math.sin(t.yaw), y:t.y,
        yaw:t.yaw, pitch:t.pitch || 0, roll:0, yawRate:0, speed:0, lateralSpeed:0,
        vx:0, vz:0, accel:0, lateralG:0, gear:1, rpm:C.idleRPM, steer:0,
        throttle:0, brake:0, handbrake:0, impact:0, slip:0, skid:0, offRoad:false,
        power:0, regen:0, motorRPM:0,
        _hb:0, _revHold:0, _shift:0, _rack:0, _contact:0, _wall:0, _pitch:0
      });
      const profile = tune(p);
      if (profile.turbo || profile.hybrid) {
        p.rpm = profile.idleRPM; p.boost = 0;
      } else if (Object.prototype.hasOwnProperty.call(p, 'boost')) delete p.boost;
      return p;
    }
    function tick(p, input, h) {
      const C = tune(p), L = C.wheelbase, a = C.frontArm, b = L-a;
      const f = b/L, r = a/L, inertia = C.inertia;
      const gas = unit(finite(+input.gas)), foot = unit(finite(+input.brake));
      const hb = unit(finite(+input.handbrake)), steer = clamp(finite(+input.steer), -1, 1);
      const t = track.at(p.s), roadError = wrap(p.yaw - t.yaw);
      const u0 = clamp(finite(p.speed), -C.maxReverse, C.maxSpeed), U = Math.abs(u0);
      let u = u0, v = -clamp(finite(p.lateralSpeed), -20, 20), w = finite(p.yawRate);
      const dirt = smooth((Math.abs(p.d)-5.45)/1.03), fast = smooth((U-4)/43);
      p.impact *= Math.exp(-h/.118);
      p._contact = Math.max(0, p._contact-h);
      p._wall = Math.max(0, p._wall-h);
      p._shift = Math.max(0, p._shift-h);

      // No gear-direction change on a brake tap or while still rolling.
      if (p.gear < 0 && gas > .05 && u >= -.09) {
        p.gear = 1; p._revHold = 0; p._shift = 0;
      }
      if (p.gear > 0) {
        p._revHold = foot > .18 && gas < .05 && hb < .1 && U < .10 ? p._revHold+h : 0;
        if (p._revHold >= C.reverseDelay) { p.gear = -1; p._shift = 0; }
      }
      const reverse = p.gear < 0;
      const brake = reverse ? gas : foot;
      const demand = (reverse ? foot : gas) * (1-brake);
      p.throttle = blend(p.throttle, demand, h, demand > p.throttle ? C.driveRise : .044);
      p.brake = blend(p.brake, brake, h, C.response);
      p.handbrake = hb;
      p._hb = blend(p._hb, hb, h, hb > p._hb ? .066 : .128);
      if (C.electric) {
        p.gear = reverse ? -1 : 1; p._shift = 0;
      } else if (!reverse && !p._shift) {
        const g = p.gear;
        if (g < (C.maxGear || 6) && u >= C.shiftAt[g]) p.gear++;
        else if (g > 1 && u < .81*C.shiftAt[g-1]) p.gear--;
        if (g !== p.gear) p._shift = C.shiftDuration || .165;
      }

      // A filtered, speed-sensitive steering rack. Small analog inputs remain useful.
      const stick = Math.sign(steer)*unit((Math.abs(steer)-.018)/.982);
      const cmd = stick*(.77 + .23*stick*stick);
      p._rack = blend(p._rack, cmd, h, C.steerTime*(cmd*p._rack < 0 ? .065 :
                      Math.abs(cmd) < Math.abs(p._rack) ? .075 : .119 + .055*fast));
      const lock = .047 + .512/(1+.0128*U*U);
      p.steer = p._rack*lock*C.steerLock;
      const delta = p.steer;
      const grade = -(t.pitch || 0)*9.81*Math.cos(roadError);
      // Backing away from a rail swings the nose out first. Avoid pinning it by
      // repeatedly cancelling the yaw, and ease the shoulder drag at a crawl.
      const backingOut = reverse && p.d*p._rack>0 && Math.abs(p.d)>C.halfWidth;
      const relief = backingOut ? smooth(Math.abs(p._rack)*2)*smooth((2.6-U)/1.8) : 0;
      const drag = .18 + C.linearDrag*U + C.airDrag*U*U + dirt*(1.65 + .105*U - 1.2*relief);
      // A single-speed motor tapers off at high shaft speed; the six-speed R6
      // can carry more speed on the longest straights.
      const available = C.electric ? C.powerLimit - 35*smooth((U-38)/22) : C.powerLimit;
      const targetCut = C.shiftCutWindow == null ? .064 : C.shiftDuration-C.shiftCutWindow;
      const shifting = p._shift > targetCut;
      // Pressure takes time to build on the V8 and bleeds when lifting.
      // The V12 keeps a bounded pedal/shift-dependent low-speed torque fill.
      // Neither alters any of the six older drive curves.
      if (C.turbo) {
        const target = reverse ? 0 : p.throttle * (.36+.64*smooth((p.rpm-1950)/2900)) * (shifting?.70:1);
        const boost = unit(finite(p.boost));
        p.boost = blend(boost,target,h,target>boost?.132:.153);
      } else if (C.hybrid) {
        const target = reverse ? 0 : p.throttle * (.32+.51*smooth((37-U)/37)+.17*(shifting?1:0));
        const boost = unit(finite(p.boost));
        p.boost = blend(boost,target,h,target>boost?.060:.115);
      }
      const gain = C.turbo ? .875+.125*p.boost : C.hybrid ? .943+.069*p.boost : 1;
      const engine = reverse ? -3.95 : Math.min(C.maxDrive*gain, available/Math.max(U, 1));
      const drive = engine*p.throttle * (1 - .69*p._hb) * (1 - dirt*.39)
                  * (shifting ? (C.shiftCut ?? .31) : 1);
      const stop = (C.brake*p.brake + C.handbrake*p._hb*(1-.77*p.brake))*(1-.31*dirt);
      // Static rolling hold at rest, kinetic drag otherwise; never brake through zero.
      let thrust = drive + grade*smooth(U/.65);
      if (reverse && u >= 0 || !reverse && u <= 0) thrust = drive;
      const free = u + thrust*h;
      // Blend regenerative retardation OUT as pedal braking fades IN: no double count.
      const coastRegen = reverse ? 0 : C.regen*(1-p.throttle)*(1-p.brake)*smooth(U/6);
      const resist = stop + drag + (1-p.throttle)*.57*smooth(U/5) + coastRegen;
      const ax = (Math.sign(free)*Math.max(0, Math.abs(free) - h*resist) - u)/h;

      // Front/rear slip angles: separate axle loads, friction budgets and saturation.
      // At parking speeds and in reverse use the geometric rear-axle pivot.
      // Its body-frame lateral velocity isn't sliding or an extra source of thrust.
      const k = reverse ? 0 : smooth((U-3)/5);
      const grip = (C.grip+(C.aeroGain||0)*smooth((U-22)/39))*(1-.32*dirt);
      const load = clamp(-ax*C.transfer, -.069, .105);
      const capF = grip*(f+load)*Math.sqrt(1-.63*p.brake*p.brake);
      const capR = grip*(r-load)*Math.sqrt(1-.53*p.brake*p.brake)
                 * (1-.71*p._hb) * (1-.046*p.throttle);
      const invU = 1/Math.max(U, 5.5);
      const alphaF = delta*Math.sign(u)-Math.atan((v+a*w)*invU);
      const alphaR = -Math.atan((v-b*w)*invU);
      const front = capF * Math.tanh(C.frontStiff*alphaF/capF);
      const rear = capR * Math.tanh(C.rearStiff*alphaR/capR);
      const fy = front*Math.cos(delta), lateral = fy + rear;
      // Yaw damping builds up with body slip; the handbrake opens a wider drift window.
      const beta = Math.atan2(v, Math.max(U, 3.5));
      const stability = smooth((Math.abs(beta)-.038-.035*p._hb)/.17);
      const assist = clamp(-roadError*1.05, -.145, .145)
                   * (1-smooth((Math.abs(roadError)-.11)/.31))
                   * (1-smooth(Math.abs(p._rack)*3.5)) * (1-p._hb) * (u>0?1:0);
      let dynW = w+h*((a*fy-b*rear)/inertia - .34*w
               + stability*(16*beta-3.6*w) + 2.9*assist);
      const yawBound = Math.min(1.68, (grip*(1.33+.73*p._hb))/Math.max(U, 4));
      dynW = clamp(dynW, -yawBound, yawBound);
      const kinW = u*Math.tan(delta)/L, kinV = b*kinW;
      const w1 = (1-k)*blend(w, kinW, h, .071) + k*dynW;
      const midW = .5*(w1+w);
      // Rotate velocity into the new body frame rather than injecting energy via Euler rotation.
      const theta = midW*h, cs = Math.cos(theta), sn = Math.sin(theta);
      const rollSpeed = u + h*ax;
      const uf = rollSpeed - h*front*Math.sin(delta);
      const vf = v + h*lateral;
      u = clamp((1-k)*rollSpeed + k*(uf*cs + vf*sn),
                reverse ? -C.maxReverse : 0, reverse ? 0 : C.maxSpeed);
      v = (1-k)*blend(v, kinV, h, .075) + k*(vf*cs-uf*sn);
      w = w1;
      if (Math.abs(u)<.025 && Math.abs(drive)<resist) {
        u = 0; v = 0; w = 0;
      }
      p.yaw += theta;
      const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
      p.x += (-u*sin-v*cos)*h; p.z += (-u*cos+v*sin)*h;
      const q = track.nearest(p.x, p.z, p.s);
      p.s = q.s; p.d = q.d;
      // Resolve only the excess normal displacement. Keep tangential momentum, lose
      // speed on a scrape and damp the outward heading so a wall cannot trap the car.
      if (Math.abs(p.d) > edge) {
        const side = Math.sign(p.d), excess = p.d-side*edge;
        p.x -= Math.cos(q.yaw)*excess; p.z += Math.sin(q.yaw)*excess; p.d = side*edge;
        let err = wrap(p.yaw-q.yaw);
        const out = Math.max(0, -side*(u*Math.sin(err)+v*Math.cos(err)));
        const tangent = u*Math.cos(err)-v*Math.sin(err);
        const hit = out > .28 && p._wall <= 0;
        if (hit) p.impact = Math.max(p.impact, unit(out*.125+.08));
        p._wall = .12;
        // Near perpendicular, tiny tangent errors mustn't turn a front impact
        // into a trip back down the road. Respect genuine wrong-way driving.
        if (Math.cos(err)<-.24) err = wrap(err+PI);
        const pivot = backingOut && Math.abs(err)<1.3;
        if (out>1e-6 && !pivot) p.yaw -= clamp(err, -2.65*h, 2.65*h);
        w *= Math.exp(-h*(pivot?1.5:13));
        // Pay the normal impulse once, not once per substep of a long scrape.
        const retained = hit ? Math.max(0, Math.abs(tangent) - .2*out) : Math.abs(u);
        u = Math.sign(u)*Math.min(Math.abs(u), retained)*Math.exp(-h*(.73+2.4*Math.abs(err)));
        v = 0;
      }
      p.speed = u; p.lateralSpeed = -v; p.yawRate = w;
      p.y = q.y; p.offRoad = Math.abs(p.d)>C.halfWidth;
      p.accel = blend(p.accel, clamp((u-u0)/h, -16, 9), h, .085);
      p.lateralG = blend(p.lateralG, (k*lateral + (1-k)*u*w)/9.81, h, .085);
      p._pitch = blend(p._pitch, C.bodyPitch*p.accel, h, .084);
      p.pitch = (q.pitch || 0)*Math.cos(p.yaw-q.yaw) + p._pitch;
      p.roll = blend(p.roll, -clamp(C.bodyRoll*p.lateralG, -.069, .069), h, .087);
      const slip = Math.max(smooth((Math.abs(alphaF)-.082)/.172),
                     smooth((Math.abs(alphaR)-.046)/.124), smooth((Math.abs(beta)-.04)/.163));
      p.slip = blend(p.slip, k*smooth((U-4.5)/6)*slip, h, .067);
      p.skid = unit(Math.max(p.slip, k*p._hb*.89, k*p.brake*.34));
      p.power = unit(Math.abs(drive*u)/C.powerLimit);
      p.regen = C.electric && !reverse ? unit((coastRegen+2.7*p.brake)*Math.abs(u)/130) : 0;
      p.motorRPM = C.electric ? 18000*Math.abs(u)/C.maxSpeed : 0;
      const targetRPM = C.electric ? C.idleRPM+(C.redline-C.idleRPM)*(p.motorRPM/18000) :
          Math.max(C.idleRPM+p.throttle*(C.launchRPM == null ? 1320 : C.launchRPM-C.idleRPM),
            (C.shiftRPM || 7180)*Math.abs(u)/(reverse?12:C.shiftAt[p.gear]));
      p.rpm = blend(p.rpm, clamp(targetRPM, C.idleRPM, C.redline), h, .068);
      velocity(p);
    }
    function step(p, input, dt) {
      if (!Number.isFinite(dt) || dt<=0) return p;
      if (!Number.isFinite(p._rack+p.x+p.z+p.yaw+p.s+p.d+p.speed+p.rpm+p.gear+
          p.pitch+p.roll+p.brake+p.impact+p.throttle+p._hb+p.accel+p.lateralG+p.slip+
          p._revHold+p._wall+p._contact+p._shift+p._pitch) ||
          !Number.isInteger(p.gear) || p.gear===0 || p.gear < -1 || p.gear > (tune(p).maxGear || 6))
        reset(p, finite(p.s), finite(p.d));
      const span = Math.min(dt, .1), n = Math.ceil(span/C.step-1e-10) || 1;
      for (let i=0; i<n; i++) tick(p, input || {}, span/n);
      return p;
    }

    // The opponent navigator handles avoidance. A final soft contact never awards
    // forward speed or changes progress, and pushes sideways at a bounded speed.
    function contact(p, rival, dt = C.step) {
      if (!rival || rival===p || !Number.isFinite(p.s+p.d+rival.s+rival.d)) return false;
      let ds = rival.s-p.s;
      const len = track.length;
      if (Number.isFinite(len) && len > 20) ds -= len*Math.round(ds/len);
      const own = tune(p), other = tune(rival);
      const dd = p.d-rival.d, dx = .5*(own.contactWidth+other.contactWidth)-Math.abs(dd);
      const dz = .5*(own.contactLength+other.contactLength)-Math.abs(ds);
      if (dx<=0 || dz<=0) return false;
      const h = clamp(finite(dt),0,.05);
      if (!h) return false;
      const speedDiff = p.speed - finite(rival.speed);
      const side = Math.sign(dd) || (p.d>0 ? -1 : 1);
      const push = clamp(side*Math.min(dx, h*(1.55+Math.min(3, Math.abs(speedDiff)*.19))),
                         -edge-p.d, edge-p.d);
      const q = track.at(p.s);
      p.x += push*Math.cos(q.yaw); p.z -= push*Math.sin(q.yaw); p.d += push;
      p.offRoad = Math.abs(p.d) > C.halfWidth;
      if (Math.sign(ds)*speedDiff > 0 && ds*p.speed > 0) {
        const loss = Math.min(Math.abs(speedDiff), Math.abs(p.speed)) *
                     (1-Math.exp(-h*12*unit(dx/.65)));
        p.speed -= Math.sign(p.speed)*loss;
      }
      if (p.lateralSpeed*side<0) p.lateralSpeed *= Math.exp(-h*10);
      if (!p._contact) p.impact = Math.max(p.impact, .12+.72*unit(Math.abs(speedDiff)/16));
      p._contact = .14;
      velocity(p);
      return true;
    }
    return { reset, step, contact, setup, profiles };
  }
  root.WBDrive = Object.freeze({ create, setup, profiles });
})(typeof window !== 'undefined' ? window : globalThis);
