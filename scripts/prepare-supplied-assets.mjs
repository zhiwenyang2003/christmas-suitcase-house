import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { crc32, deflateSync } from 'node:zlib';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { FloatType } from 'three';

// Run with Node 24 on Windows from the project folder.
const incoming = 'assets/incoming';
const scratch = fs.mkdtempSync(incoming + '/.prepare-assets-');
const materials = ['brown_leather','rough_linen','oak_wood_planks','coated_pine','teak_veneer','rosewood_veneer1'];
fs.mkdirSync('public/models', { recursive: true });
fs.mkdirSync('public/materials', { recursive: true });
// This directory is created by this process and contains working copies only.
process.on('exit', () => fs.rmSync(scratch, { recursive: true, force: true }));
const modelFile = fs.readdirSync(incoming + '/models').find(name => name.startsWith('圣诞树'));
const original = fs.readFileSync(incoming + '/models/' + modelFile);
const jsonLength = original.readUInt32LE(12);
const source = JSON.parse(original.subarray(20, 20 + jsonLength));
const binary = original.subarray(28 + jsonLength);
const range = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => first + i);
const groups = {
  'christmas-tree': [782, 28, 36, 100, 599, ...range(141, 151)],
  'fireplace': [379, 104, 105, 129, 172, 173, 380, 420, 427, 434, 451],
  'coffee-table': [156, ...range(157, 165), ...range(168, 171)],
  'books': [205, 206, 207, 208, 209, 215, 217, 224, 225, 226],
  'dining-set': [...range(460, 466), ...range(470, 549)],
  'evergreen': [137, 490],
};
const usable = i => i !== 367 && (source.nodes[i].mesh !== undefined || source.nodes[i].children?.some(usable));
const usedNodes = new Set();
function markNode(i) {
  if (!usable(i) || usedNodes.has(i)) return;
  usedNodes.add(i);
  source.nodes[i].children?.forEach(markNode);
}
Object.values(groups).flat().forEach(markNode);
const usedImages = new Set();
const alphaImages = new Set();
function findTextures(object) {
  for (const [key, value] of Object.entries(object)) {
    if (/texture$/i.test(key) && Number.isInteger(value.index)) usedImages.add(source.textures[value.index].source);
    else if (value && typeof value === 'object') findTextures(value);
  }
}
for (const i of usedNodes) {
  const mesh = source.meshes[source.nodes[i].mesh];
  mesh?.primitives.forEach(p => {
    if (p.material === undefined) return;
    const material = source.materials[p.material];
    findTextures(material);
    const color = material.pbrMetallicRoughness?.baseColorTexture;
    if (color && material.alphaMode && material.alphaMode !== 'OPAQUE') alphaImages.add(source.textures[color.index].source);
  });
}
const imageFolder = scratch + '/model-images';
fs.mkdirSync(imageFolder, { recursive: true });
for (const i of usedImages) {
  const view = source.bufferViews[source.images[i].bufferView];
  fs.writeFileSync(imageFolder + '/' + i + '.img', binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength));
}
execFileSync('powershell.exe', ['-NoProfile', '-Command', `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem
foreach ($name in @(${materials.map(name=>`'${name}_1k'`).join(',')})) {
  $folder = Join-Path (Get-Location) "${scratch}/$name"
  [IO.Directory]::CreateDirectory($folder) | Out-Null
  $archive = [IO.Compression.ZipFile]::OpenRead((Join-Path (Get-Location) "${incoming}/textures/$name.zip"))
  try {
    foreach ($entry in $archive.Entries) {
      if ($entry.Name -match '_(diff|albedo|arm|nor_gl)_1k\\.(jpg|exr)$') {
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $folder $entry.Name))
      }
    }
  } finally { $archive.Dispose() }
}
$jpeg = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$params = [Drawing.Imaging.EncoderParameters]::new(1)
$params.Param[0] = [Drawing.Imaging.EncoderParameter]::new([Drawing.Imaging.Encoder]::Quality,[long]89)
Get-ChildItem '${imageFolder}' -Filter *.img | ForEach-Object {
  $image = [Drawing.Image]::FromFile($_.FullName)
  $cap = if ($_.BaseName -in @(${[...usedImages].filter(i=>/fireplace|branch|ribbon|tree_01/i.test(source.images[i].name)).join(',')})) { 1024 } else { 512 }
  $scale = [Math]::Min(1.0, $cap / [Math]::Max($image.Width, $image.Height))
  $resized = [Drawing.Bitmap]::new([int]($image.Width * $scale), [int]($image.Height * $scale), [Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [Drawing.Graphics]::FromImage($resized)
  $graphics.CompositingMode = [Drawing.Drawing2D.CompositingMode]::SourceCopy
  $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.DrawImage($image, 0, 0, $resized.Width, $resized.Height)
  if ([int]$_.BaseName -in @(${[...alphaImages].join(',')})) {
    $resized.Save([IO.Path]::ChangeExtension($_.FullName, 'png'), [Drawing.Imaging.ImageFormat]::Png)
  } else {
    $resized.Save([IO.Path]::ChangeExtension($_.FullName, 'jpg'), $jpeg, $params)
  }
  $graphics.Dispose()
  $resized.Dispose()
  $image.Dispose()
}
`], { stdio: 'inherit' });

function writeModel(name, list) {
  const gltf = { asset: source.asset, scene: 0, scenes: [{ nodes: [] }], buffers: [{ byteLength: 0 }] };
  const remaps = {};
  const chunks = [];
  let offset = 0;

  function addBytes(bytes, view = {}) {
    const index = gltf.bufferViews.length;
    gltf.bufferViews.push({ ...view, buffer: 0, byteOffset: offset, byteLength: bytes.length });
    const padding = (4 - bytes.length % 4) % 4;
    chunks.push(bytes, Buffer.alloc(padding));
    offset += bytes.length + padding;
    return index;
  }
  gltf.bufferViews = [];

  function copy(type, index) {
    if (index === undefined) return undefined;
    const map = remaps[type] ??= new Map();
    if (map.has(index)) return map.get(index);
    if (type === 'bufferViews') {
      const view = source.bufferViews[index];
      const start = view.byteOffset ?? 0;
      const result = addBytes(binary.subarray(start, start + view.byteLength), view);
      map.set(index, result);
      return result;
    }

    const objects = gltf[type] ??= [];
    const result = objects.length;
    const value = structuredClone(source[type][index]);
    objects.push(value);
    map.set(index, result);

    if (type === 'nodes') {
      value.mesh = copy('meshes', value.mesh);
      value.children = value.children?.filter(usable).map(i => copy('nodes', i));
      value.extras = { sourceNode: index };
    } else if (type === 'meshes') {
      for (const p of value.primitives) {
        p.material = copy('materials', p.material);
        p.indices = copy('accessors', p.indices);
        for (const key of Object.keys(p.attributes)) p.attributes[key] = copy('accessors', p.attributes[key]);
      }
    } else if (type === 'accessors') {
      value.bufferView = copy('bufferViews', value.bufferView);
    } else if (type === 'materials') {
      const update = object => {
        for (const [key, property] of Object.entries(object)) {
          if (/texture$/i.test(key) && Number.isInteger(property.index)) property.index = copy('textures', property.index);
          else if (property && typeof property === 'object') update(property);
        }
      };
      update(value);
    } else if (type === 'textures') {
      value.source = copy('images', value.source);
      value.sampler = copy('samplers', value.sampler);
    } else if (type === 'images') {
      const transparent = alphaImages.has(index);
      value.bufferView = addBytes(fs.readFileSync(imageFolder + '/' + index + (transparent ? '.png' : '.jpg')));
      value.mimeType = transparent ? 'image/png' : 'image/jpeg';
    }
    return result;
  }

  gltf.scenes[0].nodes = list.filter(usable).map(i => copy('nodes', i));
  gltf.extensionsUsed = source.extensionsUsed;
  gltf.buffers[0].byteLength = offset;
  const json = Buffer.from(JSON.stringify(gltf));
  const alignment = Buffer.alloc((4 - json.length % 4) % 4, 0x20);
  const head = Buffer.alloc(20);
  head.write('glTF');
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + json.length + alignment.length + offset, 8);
  head.writeUInt32LE(json.length + alignment.length, 12);
  head.write('JSON', 16);
  const binHead = Buffer.alloc(8);
  binHead.writeUInt32LE(offset);
  binHead.write('BIN\0', 4);
  const file = Buffer.concat([head, json, alignment, binHead, ...chunks]);
  fs.writeFileSync('public/models/' + name + '.glb', file);
  console.log(name, (file.length / 1e6).toFixed(2) + ' MB');
}

for (const [name, ids] of Object.entries(groups)) writeModel(name, ids);
fs.copyFileSync(incoming + '/models/黑猫.glb', 'public/models/black-cat.glb');

function pngChunk(tag, payload) {
  const result = Buffer.alloc(payload.length + 12);
  result.writeUInt32BE(payload.length);
  result.write(tag, 4);
  payload.copy(result, 8);
  result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4);
  return result;
}

for (const name of materials) {
  const src = scratch + '/' + name + '_1k/' + name;
  const dest = 'public/materials/' + name;
  fs.mkdirSync(dest, { recursive: true });
  fs.copyFileSync(src + (name === 'brown_leather' ? '_albedo' : '_diff') + '_1k.jpg', dest + '/color.jpg');
  fs.copyFileSync(src + '_arm_1k.jpg', dest + '/arm.jpg');
  const exr = fs.readFileSync(src + '_nor_gl_1k.exr');
  const { data, width, height } = new EXRLoader().setDataType(FloatType)
    .parse(exr.buffer.slice(exr.byteOffset, exr.byteOffset + exr.byteLength));
  const stride = width * 3 + 1;
  const scanlines = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const row = (height - 1 - y) * width * 4;
    for (let x = 0; x < width; x++) {
      for (let channel = 0; channel < 3; channel++) {
        scanlines[y * stride + 1 + x * 3 + channel] = Math.round(255 * Math.min(1, Math.max(0, data[row + x * 4 + channel])));
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  fs.writeFileSync(dest + '/normal.png', Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(scanlines)), pngChunk('IEND', Buffer.alloc(0)),
  ]));
}
