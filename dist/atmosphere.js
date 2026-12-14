'use strict';

// A low-resolution software shader. It works with the same Canvas 2D
// renderer on phones and on browsers without hardware acceleration.
function createAtmosphere(worldWidth, worldHeight, trees) {
  const width = Math.ceil(worldWidth / 2);
  const height = Math.ceil(worldHeight / 2);
  const pixelCount = width * height;
  const lightField = new Float32Array(pixelCount);
  const moonField = new Float32Array(pixelCount);
  const fogBed = new Float32Array(pixelCount);
  const lightCanvas = document.createElement('canvas');
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = width;
  moonCanvas.height = height;
  const moonContext = moonCanvas.getContext('2d');
  const moonImage = moonContext.createImageData(width, height);
  const dither = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const fogCanvas = document.createElement('canvas');
  lightCanvas.width = fogCanvas.width = width;
  lightCanvas.height = fogCanvas.height = height;
  const lightContext = lightCanvas.getContext('2d');
  const fogContext = fogCanvas.getContext('2d');
  const lightImage = lightContext.createImageData(width, height);
  const fogImage = fogContext.createImageData(width, height);
  let lastUpdate = -Infinity;

  const clamp01 = value => Math.max(0, Math.min(1, value));
  const ellipse = (x, y, a, b) => Math.exp(-((x/a)**2 + (y/b)**2)*2);
  // The moon is offscreen at upper left. Project the crowns onto axes
  // parallel and perpendicular to the incoming light.
  const dx = 0.84, dy = 0.54;
  const crowns = trees.map(({x,y,h,w,lean}) => {
    const crownX = x+lean*.42, crownY = y-h*.53;
    return {
      along: crownX*dx+crownY*dy,
      across: crownY*dx-crownX*dy,
      radius: Math.hypot(w*.39*dy,h*.28*dx)
    };
  });
  const beams = [
    {x:120,y:145,length:213,width:13},
    {x:166,y:205,length:214,width:18},
    {x:294,y:99,length:187,width:15}
  ].map(beam => ({...beam,along:beam.x*dx+beam.y*dy,across:beam.y*dx-beam.x*dy}));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y*width+x;
      const wx = x*2, wy = y*2;
      const depth = wy-158;
      const spread = 11 + Math.max(0, depth)*0.67;
      const bounce = ellipse(wx-303, wy-181, 62, 39)*0.30;
      const door = depth >= 0
        ? ellipse(wx-293-depth*0.08, depth, spread, 63)*0.64 : 0;
      const window = wy >= 147
        ? ellipse(wx-332, wy-155, 26+(wy-147)*0.45, 42)*0.31 : 0;
      lightField[i] = clamp01(door + window + bounce);
      const along = wx*dx+wy*dy, across = wy*dx-wx*dy;
      let transmission = 1;
      for (const crown of crowns) {
        const distance = along-crown.along;
        if (distance <= 0) continue;
        const soften = clamp01(distance/18)*(1-0.40*clamp01(distance/220));
        transmission *= 1-0.83*soften*ellipse(across-crown.across,0,crown.radius,1);
      }
      let moon = 0;
      for (const beam of beams) {
        const length = along-beam.along;
        const offset = across-beam.across;
        moon += 0.77*ellipse(length,offset,beam.length,beam.width)
          + 0.31*ellipse(length+12,offset-beam.width*.93,beam.length*.82,beam.width*.23)
          + 0.22*ellipse(length-16,offset+beam.width*.90,beam.length*.78,beam.width*.18);
      }
      moonField[i] = clamp01(moon*transmission);
      fogBed[i] =
        0.025 +
        0.50*ellipse(wx-123, wy-183, 158, 42) +
        0.50*ellipse(wx-335, wy-191, 153, 47) +
        0.38*ellipse(wx-250, wy-111, 173, 37) +
        0.44*ellipse(wx-121, wy-251, 151, 31);
    }
  }

  // Tileable value noise. Two layers drift at different rates and directions.
  const noiseSize = 32;
  const noise = new Float32Array(noiseSize * noiseSize);
  let seed = 271;
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525)+1013904223) >>> 0;
    noise[i] = seed / 4294967296;
  }
  function sample(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x-ix, fy = y-iy;
    const sx = fx*fx*(3-2*fx), sy = fy*fy*(3-2*fy);
    const rowA = (iy & 31)*noiseSize, rowB = ((iy+1) & 31)*noiseSize;
    const left = ix & 31, right = (ix+1) & 31;
    const a = noise[rowA+left] + (noise[rowA+right]-noise[rowA+left])*sx;
    const b = noise[rowB+left] + (noise[rowB+right]-noise[rowB+left])*sx;
    return a + (b-a)*sy;
  }

  function renderFields(time) {
    if (time-lastUpdate < 1/20) return;
    lastUpdate = time;
    const light = lightImage.data, fog = fogImage.data, moon = moonImage.data;
    const moonPulse = .07*Math.sin(time*.42);
    const voltage = 0.96 + 0.028*Math.sin(time*2.4) + 0.012*Math.sin(time*5.1+0.63);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y*width+x, pixel = i*4;
        const drift = Math.sin(y*.066+time*.36)*.55;
        const broad = sample(x*.039-time*.42+drift, y*.108+time*.094);
        const fine = sample(x*.098-time*.68+8, y*.197-time*.13+drift);
        const density = clamp01((broad*.72+fine*.28-.32)*2.35)*fogBed[i];
        const warmLight = lightField[i]*voltage*(.91+.13*fine);
        const moonlight = moonField[i]*(.54+.39*broad+moonPulse);
        const westFade = clamp01(x / 32);
        const grain = dither[(x&3)+(y&3)*4]/16;
        // Resolve the moon in steps on the pixel grid, with a fixed dither
        // threshold so the edge breaks into pixels without sparkling.
        const moonStep = Math.min(6, Math.floor(moonlight*6+grain));
        moon[pixel] = 152;
        moon[pixel+1] = 198;
        moon[pixel+2] = 240;
        moon[pixel+3] = moonStep*43*westFade;
        light[pixel] = 245;
        light[pixel+1] = 158;
        light[pixel+2] = 72;
        light[pixel+3] = 133*warmLight;
        const amber = clamp01(warmLight*1.56);
        fog[pixel] = 128+105*amber;
        fog[pixel+1] = 154+27*amber+8*moonlight;
        fog[pixel+2] = 161-62*amber+17*moonlight;
        const stationMist = clamp01((x-18)/(width*.48));
        const opacity = Math.min(.52,density*(.23+.66*stationMist+.17*amber)*westFade);
        fog[pixel+3] = Math.round(255*opacity/3)*3;
      }
    }
    lightContext.putImageData(lightImage,0,0);
    moonContext.putImageData(moonImage,0,0);
    fogContext.putImageData(fogImage,0,0);
  }

  return {
    drawGroundLight(context, time) {
      renderFields(time);
      context.save();
      context.globalCompositeOperation = 'soft-light';
      context.imageSmoothingEnabled = false;
      context.drawImage(moonCanvas, 0, 0, worldWidth, worldHeight);
      context.globalCompositeOperation = 'screen';
      context.globalAlpha = .18;
      context.drawImage(moonCanvas, 0, 0, worldWidth, worldHeight);
      context.globalAlpha = 1;
      context.imageSmoothingEnabled = true;
      context.drawImage(lightCanvas, 0, 0, worldWidth, worldHeight);
      context.restore();
    },
    drawFog(context, time) {
      context.drawImage(fogCanvas, 0, 0, worldWidth, worldHeight);
      const pulse = 0.96 + 0.04*Math.sin(time*2.4);
      for (const [x,y,radius,opacity] of [[290,131,22,.41],[330,135,24,.31]]) {
        const bloom = context.createRadialGradient(x,y,0,x,y,radius);
        bloom.addColorStop(0, `rgba(255,181,88,${opacity*pulse})`);
        bloom.addColorStop(.46, `rgba(234,138,52,${opacity*pulse*.30})`);
        bloom.addColorStop(1,'rgba(234,138,52,0)');
        context.fillStyle = bloom;
        context.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
    }
  };
}
