(() => {
    const BLOCK_LENGTH = 280;
    const END_FRAME = 4000;
    const TRAVEL = 1.12;
    const BOSS_GROUND = -END_FRAME * TRAVEL - 58;
    const RISE_START = 32;
    const RISE_END = 128;
    const FOV = 56;
    const groundColor = '#444c55';
    const wallColors = ['#75869e', '#aeadad', '#718897', '#9b8983', '#939293', '#577988'];
    const columns = [-376, -290, -203, -123, -56, 55, 121, 202, 294, 382];
    const city = new Map();
    const clamp = n => Math.max(0, Math.min(1, n));

    function random(seed) {
        return () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
    }

    function layout(index) {
        if (city.has(index)) return city.get(index);
        const rand = random(index + 8321);
        const z = -index * BLOCK_LENGTH;
        const district = index < 3 ? 'waterfront' : index < 7 ? 'towers' : index < 12 ? 'mixed' : 'industrial';
        const arena = Math.abs(z - BOSS_GROUND) <= 365;
        const pavement = [];
        const buildings = [];
        const surface = (x, depth, width, length, color, y = 0.025) => {
            pavement.push({ x, z: depth, width, length, color, y });
        };
        const building = (x, depth, width, length, bottom, height, wall, roof) => {
            buildings.push({ x, z: depth, width, length, bottom, height, wall, roof });
        };

        // Each block has a different cross-street and parcel layout.
        const roadX = Math.sin(index * 0.7) * 10;
        surface(roadX, z, 38, BLOCK_LENGTH, '#383f49');
        surface(0, z + 126, 1120, 29, '#393f47');
        for (const sign of [-1, 1]) {
            surface(roadX + sign * 21, z, 3.5, BLOCK_LENGTH, '#a2a09b', 0.065);
            for (let j = 0; j < 8; j++) {
                surface(roadX + sign * 8, z - 117 + j * 30, 0.6, 8, '#b3ada0', 0.09);
            }
        }
        for (let i = 0; i < 9; i++) {
            surface(roadX - 16 + i * 4, z + 109, 1.75, 6, '#aaaca8', 0.095);
        }

        for (let i = 0; i < columns.length; i++) {
            const x = columns[i];
            if (arena && Math.abs(x) < 100) continue;
            if (district === 'waterfront' && x < -100) continue;
            const parcelWidth = Math.abs(x) < 70 ? 47 + rand() * 9 : 58 + rand() * 13;
            surface(x, z - 8, parcelWidth + 9, 222, '#71757a', 0.08);
            for (const side of [-1, 1]) {
                const parcelZ = z - 8 + side * (48 + rand() * 11);
                if ((i + index + side) % 8 === 0) {
                    surface(x, parcelZ, parcelWidth - 7, 92, '#586f64', 0.11);
                    surface(x + 1, parcelZ, 4, 86, '#a19a84', 0.13);
                    for (let tree = 0; tree < 4; tree++) {
                        building(x + (tree % 2 ? 15 : -18), parcelZ + (tree < 2 ? -24 : 23),
                            8 + rand() * 4, 8 + rand() * 4, 0, 6 + rand() * 4, -2, -1);
                    }
                    continue;
                }
                const tall = district === 'towers' && (i + index + (side > 0 ? 1 : 0)) % 3 !== 0;
                const width = parcelWidth * (0.48 + rand() * 0.46);
                const depth = 34 + rand() * 54;
                const height = tall ? 58 + rand() * 60 : (district === 'mixed' ? 13 : 8) + rand() * 37;
                const wall = tall ? [0, 2, 5][Math.floor(rand() * 3)] : Math.floor(rand() * wallColors.length);
                const roof = Math.floor(rand() * 12);
                const buildingX = x + (rand() - 0.5) * 14;
                if (tall) {
                    building(buildingX, parcelZ, width, depth, 0, 9, 1, 0);
                    building(buildingX + 4, parcelZ - 5, width * 0.74, depth * 0.76, 9, height - 9, wall, roof);
                    building(buildingX + 6, parcelZ, width * 0.34, depth * 0.33, height, 4, wall, 8);
                } else {
                    building(buildingX, parcelZ, width, depth, 0, height, wall, roof);
                }
            }
        }

        if (district === 'waterfront') {
            surface(-213, z, 253, BLOCK_LENGTH, '#416d83', 0.10);
            surface(-87, z, 7, BLOCK_LENGTH, '#8e9798', 0.15);
            surface(-213, z + 126, 252, 21, '#626971', 0.21);
        }
        if (arena) {
            surface(0, z - 8, 201, BLOCK_LENGTH, '#63636d', 0.12);
            for (let i = -2; i <= 2; i++) {
                surface(i * 33, z - 8, 0.8, BLOCK_LENGTH, '#787783', 0.14);
                surface(i * 36, z - 46, 28, 65, i % 2 ? '#60616e' : '#696974', 0.15);
            }
            surface(0, z + 129, 201, 1.35, '#787783', 0.14);
        }
        const block = { z, pavement, buildings };
        city.set(index, block);
        return block;
    }

    function viewAt(timer) {
        const distance = Math.min(timer, END_FRAME) * TRAVEL;
        const track = position => {
            const approach = clamp((END_FRAME * TRAVEL - position) / 490);
            const shore = -32 * clamp(1 - position / 950);
            return approach * (shore + Math.sin(position * 0.0028) * 48 + Math.sin(position * 0.0069) * 24);
        };
        return {
            index: Math.floor(distance / BLOCK_LENGTH),
            x: track(distance), y: 223 + Math.sin(distance * 0.0043) * 17, z: 95 - distance,
            tx: track(distance + 130), tz: -38 - distance
        };
    }

    function textureTiles(T, source, cols, rows, colors) {
        return Array.from({ length: cols * rows }, (_, i) => {
            const map = source?.naturalWidth ? new T.Texture(source) : null;
            if (map) {
                const insetX = 1.5 / source.naturalWidth;
                const insetY = 1.5 / source.naturalHeight;
                map.repeat.set(1 / cols - 2 * insetX, 1 / rows - 2 * insetY);
                map.offset.set(i % cols / cols + insetX, 1 - (Math.floor(i / cols) + 1) / rows + insetY);
                map.colorSpace = T.SRGBColorSpace;
                map.anisotropy = 4;
                map.needsUpdate = true;
            }
            return new T.MeshLambertMaterial({ map, color: map ? '#d7d7db' : colors[i % colors.length] });
        });
    }

    function createCity(T, assets) {
        if (window.HiragiCoast) return window.HiragiCoast.create(viewAt);
        const scene = new T.Scene();
        scene.background = new T.Color(groundColor);
        scene.fog = new T.Fog('#6e7e8b', 235, 860);
        const camera = new T.PerspectiveCamera(FOV, 1, 1, 1000);
        scene.add(new T.HemisphereLight('#e1eaff', '#62616d', 1.55));
        const sun = new T.DirectionalLight('#fff0dc', 1.85);
        sun.position.set(-110, 200, -75);
        scene.add(sun);
        const geometry = new T.BoxGeometry(1, 1, 1);
        const wallGeometry = geometry.clone();
        const indices = Array.from(geometry.index.array);
        const roofFace = geometry.groups[2];
        indices.splice(roofFace.start, roofFace.count);
        wallGeometry.setIndex(indices);
        wallGeometry.clearGroups();
        const roofGeometry = new T.PlaneGeometry(1, 1);
        roofGeometry.rotateX(-Math.PI / 2);
        const walls = textureTiles(T, assets['hiragi_stage1_build_side.webp'], 3, 2, wallColors);
        const roofs = textureTiles(T, assets['hiragi_stage1_build_top.webp'], 4, 3, ['#969da4', '#718577']);
        const tree = new T.MeshLambertMaterial({ color: '#456854' });
        const shadow = new T.MeshBasicMaterial({ color: '#292d39', transparent: true, opacity: 0.26, depthWrite: false });
        const flatMaterials = new Map();
        const groups = new Map();

        function flat(color) {
            if (!flatMaterials.has(color)) flatMaterials.set(color, new T.MeshBasicMaterial({ color }));
            return flatMaterials.get(color);
        }

        function box(group, material, x, y, z, width, height, depth) {
            const object = new T.Mesh(geometry, material);
            object.position.set(x, y, z);
            object.scale.set(width, height, depth);
            group.add(object);
        }

        box(scene, flat(groundColor), 0, -0.8, -2100, 2400, 1.5, 6100);
        function addBlock(i) {
            const group = new T.Group();
            const block = layout(i);
            const batches = new Map();
            const transform = new T.Object3D();
            function add(shape, material, x, y, z, width, height, length) {
                if (!batches.has(material)) batches.set(material, { shape, locations: [] });
                batches.get(material).locations.push([x, y, z, width, height, length]);
            }
            for (const p of block.pavement) add(geometry, flat(p.color), p.x, p.y, p.z, p.width, 0.01, p.length);
            for (const b of block.buildings) {
                if (b.bottom === 0 && b.wall !== -2) {
                    add(geometry, shadow, b.x + b.height * 0.19, 0.18, b.z + b.height * 0.19,
                        b.width + b.height * 0.39, 0.01, b.length + b.height * 0.25);
                }
                if (b.wall === -2) {
                    add(geometry, tree, b.x, b.bottom + b.height / 2, b.z, b.width, b.height, b.length);
                } else {
                    add(wallGeometry, walls[b.wall], b.x, b.bottom + b.height / 2, b.z, b.width, b.height, b.length);
                    add(roofGeometry, roofs[b.roof], b.x, b.bottom + b.height, b.z, b.width, 1, b.length);
                }
            }
            for (const [material, { shape, locations }] of batches) {
                const batch = new T.InstancedMesh(shape, material, locations.length);
                locations.forEach(([x, y, z, w, h, d], index) => {
                    transform.position.set(x, y, z);
                    transform.scale.set(w, h, d);
                    transform.updateMatrix();
                    batch.setMatrixAt(index, transform.matrix);
                });
                batch.instanceMatrix.needsUpdate = true;
                group.add(batch);
            }
            scene.add(group);
            return group;
        }

        return {
            draw(renderer, timer, width, height) {
                const view = viewAt(timer);
                for (let i = view.index - 1; i <= view.index + 3; i++) {
                    if (!groups.has(i)) groups.set(i, addBlock(i));
                }
                for (const [i, group] of groups) group.visible = i >= view.index - 1 && i <= view.index + 3;
                camera.position.set(view.x, view.y, view.z);
                camera.lookAt(view.tx, 0, view.tz);
                camera.aspect = width / height;
                camera.updateProjectionMatrix();
                renderer.render(scene, camera);
            }
        };
    }

    function projection(view, width, height) {
        const norm = Math.hypot(view.tx - view.x, view.y, view.tz - view.z);
        const fx = (view.tx - view.x) / norm, fy = -view.y / norm, fz = (view.tz - view.z) / norm;
        const horizontal = Math.hypot(fx, fz);
        const rx = -fz / horizontal, rz = fx / horizontal;
        const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
        const focal = height / (2 * Math.tan(FOV * Math.PI / 360));
        return (x, y, z) => {
            const dx = x - view.x, dy = y - view.y, dz = z - view.z;
            const depth = dx * fx + dy * fy + dz * fz;
            if (depth <= 7) return null;
            return [width / 2 + (dx * rx + dz * rz) * focal / depth,
                height / 2 - (dx * ux + dy * uy + dz * uz) * focal / depth, depth];
        };
    }

    function outline(ctx, points) {
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
        ctx.closePath();
    }

    function paintTile(ctx, face) {
        const { points, color, image, tile, cols, rows, shade } = face;
        outline(ctx, points);
        ctx.fillStyle = color;
        ctx.fill();
        if (image?.naturalWidth) {
            const [a, b, , d] = points;
            const sw = image.naturalWidth / cols, sh = image.naturalHeight / rows;
            ctx.save();
            ctx.clip();
            ctx.transform(b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1], a[0], a[1]);
            ctx.drawImage(image, (tile % cols) * sw + 1, Math.floor(tile / cols) * sh + 1,
                sw - 2, sh - 2, -0.06, -0.06, 1.12, 1.12);
            ctx.restore();
        }
        if (shade) {
            ctx.fillStyle = 'rgba(23,29,47,' + shade + ')';
            ctx.fill();
        }
    }

    function drawCityFallback(stg, ctx, w, h, cameraTimer = stg.stageTimer) {
        const view = viewAt(cameraTimer);
        const project = projection(view, w, h);
        const assets = stg.advManager?.assets;
        const floors = [], faces = [];
        ctx.fillStyle = groundColor;
        ctx.fillRect(0, 0, w, h);

        function face(target, vertices, color, image = null, tile = 0, cols = 1, rows = 1, shade = 0) {
            const points = vertices.map(v => project(...v));
            if (points.some(p => !p)) return;
            if (points.every(p => p[0] < 0) || points.every(p => p[0] > w) ||
                points.every(p => p[1] < 0) || points.every(p => p[1] > h)) return;
            const depth = points.reduce((sum, p) => sum + p[2], 0) / points.length;
            target.push({ points, depth, color, image, tile, cols, rows, shade });
        }

        for (let i = view.index - 1; i <= view.index + 3; i++) {
            const block = layout(i);
            for (const p of block.pavement) {
                // Split long ground strips so those crossing the near plane still show.
                const parts = Math.ceil(p.length / 37);
                for (let n = 0; n < parts; n++) {
                    const length = p.length / parts, z = p.z - p.length / 2 + n * length;
                    const a = p.x - p.width / 2, b = p.x + p.width / 2;
                    face(floors, [[a,p.y,z],[b,p.y,z],[b,p.y,z+length],[a,p.y,z+length]], p.color);
                }
            }
            for (const b of block.buildings) {
                const x1 = b.x - b.width / 2, x2 = b.x + b.width / 2;
                const z1 = b.z - b.length / 2, z2 = b.z + b.length / 2;
                const y1 = b.bottom, y2 = b.bottom + b.height;
                const wall = wallColors[b.wall] || '#3d6152';
                const top = b.wall === -2 ? '#668770' : '#959ba6';
                const wallMap = b.wall >= 0 ? assets?.['hiragi_stage1_build_side.webp'] : null;
                const roofMap = b.roof >= 0 ? assets?.['hiragi_stage1_build_top.webp'] : null;
                if (y1 === 0 && b.wall >= 0) {
                    const shift = b.height * 0.34;
                    face(floors, [[x1,0,z1],[x2+shift,0,z1+shift],[x2+shift,0,z2+shift],[x1,0,z2]], '#3b414b');
                }
                const z = view.z > b.z ? z2 : z1;
                const x = view.x > b.x ? x2 : x1;
                face(faces, [[x1,y2,z],[x2,y2,z],[x2,y1,z],[x1,y1,z]], wall, wallMap, b.wall, 3, 2, 0.26);
                face(faces, [[x,y2,z1],[x,y2,z2],[x,y1,z2],[x,y1,z1]], wall, wallMap, b.wall, 3, 2, 0.48);
                face(faces, [[x1,y2,z1],[x2,y2,z1],[x2,y2,z2],[x1,y2,z2]], top, roofMap, b.roof, 4, 3, 0.05);
            }
        }
        for (const floor of floors) paintTile(ctx, floor);
        faces.sort((a, b) => b.depth - a.depth);
        for (const f of faces) paintTile(ctx, f);
    }

    function riseProgress(frame) {
        const t = clamp((frame - RISE_START) / (RISE_END - RISE_START));
        return t * t * (3 - 2 * t);
    }

    function createFortress(T) {
        const scene = new T.Scene();
        const model = new T.Group();
        const stone = [0x727287, 0x626377, 0x555669, 0x4b4b5e, 0x838395];
        const purple = new T.MeshBasicMaterial({ color: 0xa657ef });
        const dark = new T.MeshLambertMaterial({ color: 0x242533 });
        const concrete = stone.map(color => new T.MeshLambertMaterial({ color }));
        const camera = new T.OrthographicCamera(-101, 101, 77, -77, 0.5, 500);
        camera.position.set(7, 163, 133);
        camera.lookAt(0, 20, 0);
        const clipping = [new T.Plane(new T.Vector3(0, 1, 0), 0.01)];
        const rendererBox = new T.Vector2();

        const ring = (w, d, c) => [[-w/2+c,-d/2],[w/2-c,-d/2],[w/2,-d/2+c],[w/2,d/2-c],
            [w/2-c,d/2],[-w/2+c,d/2],[-w/2,d/2-c],[-w/2,-d/2+c]];

        function slab(parent, width, depth, chamfer, bottom, height, taper, topMat, walls) {
            const low = ring(width, depth, chamfer);
            const high = ring(width - taper * 2, depth - taper * 2, chamfer * 0.8);
            const geometry = new T.BufferGeometry();
            const positions = [];
            const top = bottom + height;
            const vertex = (point, y) => positions.push(point[0], y, point[1]);
            for (let i = 0; i < high.length; i++) {
                const j = (i + 1) % high.length;
                geometry.addGroup(positions.length / 3, 6, i % walls.length);
                vertex(low[i], bottom); vertex(high[i], top); vertex(high[j], top);
                vertex(low[i], bottom); vertex(high[j], top); vertex(low[j], bottom);
                geometry.addGroup(positions.length / 3, 3, walls.length);
                vertex([0, 0], top); vertex(high[j], top); vertex(high[i], top);
            }
            geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
            geometry.computeVertexNormals();
            if (walls.every(material => material === topMat)) {
                geometry.clearGroups();
                parent.add(new T.Mesh(geometry, topMat));
            } else {
                parent.add(new T.Mesh(geometry, [...walls, topMat]));
            }
            return high;
        }

        function box(parent, material, x, y, z, width, height, depth) {
            const mesh = new T.Mesh(new T.BoxGeometry(width, height, depth), material);
            mesh.position.set(x, y, z);
            parent.add(mesh);
            return mesh;
        }

        const opening = new T.Group();
        const pit = new T.MeshBasicMaterial({ color: 0x292331, transparent: true, opacity: 0 });
        const rim = new T.MeshBasicMaterial({ color: 0x4d454f, transparent: true, opacity: 0 });
        slab(opening, 188, 116, 19, 0, 0.7, 0, rim, [rim]);
        slab(opening, 181, 108, 17, 0.7, 0.12, 0, pit, [pit]);
        scene.add(opening, model);

        let pulse;
        if (window.HiragiCitadel) {
            const citadel = window.HiragiCitadel;
            citadel.traverse(part => {
                if (part.material?.name === 'Pulse') pulse = part.material;
            });
            model.add(citadel);
        } else {
            const lip = slab(model, 188, 111, 19, 0, 30, 5.5, concrete[0], [concrete[2], concrete[3], concrete[1]]);
            slab(model, 166, 92, 15, 29, 4, 1, concrete[4], [concrete[2]]);
            slab(model, 119, 72, 9, 33, 7, 3, concrete[0], [concrete[2], concrete[3]]);
            slab(model, 75, 47, 6, 40, 7, 3, concrete[1], [concrete[2]]);
            slab(model, 45, 30, 5, 47, 12, 2, concrete[4], [concrete[2], concrete[1]]);
            box(model, dark, 0, 53, 14.6, 35, 5, 0.9);
            box(model, purple, 0, 52, 15.15, 23, 0.45, 0.3);

            for (let i = 0; i < lip.length; i++) {
                const a = lip[i], b = lip[(i+1) % lip.length];
                const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
                const rail = box(model, concrete[3], (a[0]+b[0])/2, 33.4, (a[1]+b[1])/2, span - 1, 3, 2.1);
                rail.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
                const tracer = box(model, purple, (a[0]+b[0])/2 * 1.018, 28, (a[1]+b[1])/2 * 1.018, span - 5, 0.45, 0.36);
                tracer.rotation.y = rail.rotation.y;
            }
            for (const x of [-72, -25, 25, 72]) {
                const rib = box(model, concrete[4], x, 16, 53, 5.4, 34, 6);
                rib.rotation.x = -0.14;
                const light = box(model, purple, x, 15.6, 56.4, 0.55, 27, 0.25);
                light.rotation.x = rib.rotation.x;
            }
            for (const side of [-1, 1]) {
                box(model, dark, side * 49, 8.8, 55.1, 31, 12, 1.3);
                box(model, concrete[2], side * 49, 8.1, 55.9, 28, 8.1, 0.6);
                box(model, purple, side * 49, 14.1, 55.95, 17, 0.46, 0.2);
                box(model, concrete[2], side * 56, 37, -15, 14, 8, 27);
                box(model, concrete[4], side * 56, 41.5, -15, 12, 1.8, 22);
                const mast = new T.Mesh(new T.CylinderGeometry(0.2, 1, 15, 7), dark);
                mast.position.set(side * 13, 65.5, -6);
                model.add(mast);
                box(model, purple, side * 13, 71, -6, 0.8, 0.7, 0.8);
            }
            const rng = random(7);
            for (let i = 0; i < 16; i++) {
                const side = i < 8 ? -1 : 1;
                const x = side * (33 + (i % 4) * 10), z = (i % 8 < 4 ? -30 : 31) + rng() * 8;
                box(model, concrete[i % 2], x, 35, z, 3 + rng() * 7, 2 + rng() * 3, 4 + rng() * 7);
            }
        }
        scene.add(new T.HemisphereLight('#d7ddff', '#514052', 1.75));
        const sun = new T.DirectionalLight('#fff0e4', 2);
        sun.position.set(-52, 92, -42);
        scene.add(sun);

        return {
            draw(renderer, boss, width, height) {
                if (!boss || boss.isHidden) return;
                const frame = boss.riseFrame;
                const reveal = riseProgress(frame);
                const death = boss.isDying ? clamp(boss.deathTimer / 180) : 0;
                model.visible = reveal > 0 && death < 1;
                model.position.y = -74 * (1 - reveal) - death * 14;
                if (pulse) {
                    const ignition = clamp((frame - 60) / 58);
                    const flash = Math.exp(-Math.pow((frame - 117) / 9, 2));
                    pulse.emissiveIntensity = .08 + ignition * 1.3 + flash * 2.6;
                }
                const open = clamp(frame / 34);
                opening.scale.set(0.65 + 0.35 * open, 1, 0.65 + 0.35 * open);
                pit.opacity = 0.94 * open;
                rim.opacity = 0.9 * open;

                renderer.getSize(rendererBox);
                const viewportW = boss.size * 2.16, viewportH = boss.size * 1.65;
                const auto = renderer.autoClear;
                const planes = renderer.clippingPlanes;
                renderer.autoClear = false;
                renderer.clippingPlanes = clipping;
                renderer.clearDepth();
                renderer.setViewport(boss.x - viewportW / 2, height - boss.y - viewportH / 2, viewportW, viewportH);
                renderer.render(scene, camera);
                renderer.setViewport(0, 0, rendererBox.x || width, rendererBox.y || height);
                renderer.clippingPlanes = planes;
                renderer.autoClear = auto;
            }
        };
    }

    const faults = Array.from({ length: 11 }, (_, i) => {
        const rnd = random(i * 1419 + 5281);
        const angle = (i / 11) * Math.PI * 2 + (rnd() - 0.5) * 0.26;
        return { angle, length: 25 + rnd() * 58, bend: (rnd() - 0.5) * 16 };
    });

    function drawFractures(ctx, boss, three) {
        const open = clamp(boss.riseFrame / 29);
        const s = boss.size;
        ctx.save();
        ctx.globalAlpha *= open;
        if (!three) {
            ctx.fillStyle = '#292432';
            const opening = 0.26 + 0.74 * open;
            outline(ctx, [[-0.94,0.08],[-0.69,-0.23],[-0.18,-0.27],[0.2,-0.22],
                [0.63,-0.25],[0.93,0.08],[0.73,0.36],[0.3,0.43],[-0.32,0.39],[-0.78,0.42]]
                .map(([x, y]) => [x * s * opening, y * s * opening]));
            ctx.fill();
        }
        ctx.strokeStyle = '#262331';
        ctx.lineWidth = 2.2;
        for (const fault of faults) {
            const cx = Math.cos(fault.angle), sy = Math.sin(fault.angle);
            // The foreground fissures remain outside the rising model.
            const x = cx * s * 0.93, y = s * (0.34 + sy * 0.28);
            if (three && y < s * 0.48 && Math.abs(x) < s * 0.87) continue;
            const length = fault.length * Math.min(1.3, s / 85) * open;
            const x1 = x + cx * length * 0.49, y1 = y + sy * length * 0.24 + fault.bend * open;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + cx * length * 0.23 - sy * 5, y + sy * length * 0.15 + cx * 3);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x + cx * length * 0.75 + sy * 6, y + sy * length * 0.49 - cx * 5);
            ctx.lineTo(x + cx * length, y + sy * length * 0.63);
            ctx.moveTo(x1, y1);
            ctx.lineTo(x1 + cx * length * 0.43 - sy * 10, y1 + sy * length * 0.36 + cx * 8);
            ctx.stroke();
        }
        const slide = clamp((boss.riseFrame - 20) / 60);
        for (const side of [-1, 1]) {
            const x = side * s * (0.63 + slide * 0.21);
            const y = s * (0.46 + slide * 0.08);
            outline(ctx, [[x-side*20,y-6],[x+side*9,y-14],[x+side*30,y-6],[x+side*20,y+4],[x-side*6,y+8]]);
            ctx.fillStyle = side < 0 ? '#777682' : '#676573';
            ctx.fill();
            ctx.strokeStyle = '#504c5a';
            ctx.lineWidth = 1.3;
            ctx.stroke();
        }
        ctx.restore();
    }

    const debris = Array.from({ length: 36 }, (_, i) => {
        const rnd = random(i * 7769 + 173);
        return { x: rnd() * 1.89 - 0.945, delay: 10 + rnd() * 108, speed: rnd() * 0.84 + 0.25,
            size: 9 + rnd() * 19, depth: rnd() * 0.27 };
    });

    function drawDust(ctx, boss) {
        const frame = boss.riseFrame;
        if (frame < 10 || frame > 225) return;
        const s = boss.size;
        for (const plume of debris) {
            const age = frame - plume.delay;
            if (age < 0 || age > 96) continue;
            const alpha = clamp(age / 11) * (1 - age / 96);
            const side = Math.sign(plume.x);
            const x = plume.x * s + side * age * plume.speed * 0.63;
            const y = s * (0.36 + plume.depth) - age * plume.speed * 0.53;
            const radius = (plume.size + age * 0.28) * Math.min(1.1, s / 89);
            const haze = ctx.createRadialGradient(x, y, radius * 0.14, x, y, radius);
            haze.addColorStop(0, 'rgba(184,175,179,' + alpha * 0.76 + ')');
            haze.addColorStop(0.57, 'rgba(140,135,146,' + alpha * 0.49 + ')');
            haze.addColorStop(1, 'rgba(100,98,112,0)');
            ctx.fillStyle = haze;
            ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
            if (age < 28) {
                ctx.fillStyle = 'rgba(61,55,65,' + alpha + ')';
                ctx.fillRect(x + age * side * 0.65, y - Math.sin(age / 28 * Math.PI) * 14, 2.4, 2);
            }
        }
    }

    // Broken pavement stays outside the silhouette. Debris follows the existing boss clock.
    const shards = Array.from({length: 53}, (_,i) => {
        const r = random(i*911 + 92173);
        return {angle: (i + r())*Math.PI*2/53, delay: 6+r()*68,
            lift: .09+r()*.29, length: .045+r()*.12, width: .02+r()*.05};
    });

    function rupture(ctx, boss) {
        const f = boss.riseFrame;
        if (f <= 0 || f > 175) return;
        const intensity = Math.sin(Math.PI*clamp(f/154));
        ctx.save();
        ctx.scale(boss.size, boss.size);
        const aura = ctx.createRadialGradient(0,.29,.28,0,.29,1.29);
        aura.addColorStop(0,'rgba(130,45,250,0)');
        aura.addColorStop(.69,'rgba(185,94,255,' + .35*intensity + ')');
        aura.addColorStop(1,'rgba(144,89,255,0)');
        ctx.fillStyle = aura;
        ctx.fillRect(-1.4,-.68,2.8,1.98);
        ctx.globalAlpha *= clamp((156-f)/36);
        for (const a of shards) {
            const age = clamp((f-a.delay)/57);
            if (!age) continue;
            const x = Math.cos(a.angle), y = Math.sin(a.angle);
            if (y < .46 && Math.abs(x) < .91) continue;
            const jump = 4*age*(1-age);
            ctx.save();
            ctx.translate(x*(1+age*.26),.32+y*(.32+age*.19)-jump*a.lift);
            ctx.rotate(a.angle+age*2.1);
            ctx.scale(a.length,a.width);
            ctx.fillStyle = '#363340';
            outline(ctx,[[-.54,.6],[-.4,-.23],[.39,-.3],[.52,.45],[.24,.83]]);
            ctx.fill();
            ctx.fillStyle = x>0 ? '#938a91' : '#b5acaa';
            outline(ctx,[[-.54,.23],[-.4,-.5],[.39,-.72],[.52,.12],[.24,.41]]);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    function drawFortress(ctx, boss, three) {
        drawFractures(ctx, boss, three);
        if (!three) {
            const image = boss.advManager?.assets?.[boss.imgSrc];
            const reveal = riseProgress(boss.riseFrame);
            const death = boss.isDying ? clamp(boss.deathTimer / 180) : 0;
            if (image?.naturalWidth && reveal > 0 && death < 1) {
                const width = boss.size * 2;
                const height = width * image.naturalHeight / image.naturalWidth;
                ctx.save();
                ctx.beginPath();
                ctx.rect(-width, -height, width * 2, height * 1.5);
                ctx.clip();
                ctx.globalAlpha *= 1 - death * .35;
                ctx.drawImage(image, -width / 2, height * (0.5 - reveal) + death * 15, width, height);
                ctx.restore();
            }
        }
        rupture(ctx, boss);
        drawDust(ctx, boss);
        return true;
    }

    window.HiragiCityVisuals = { createCity, createFortress, drawCityFallback, drawFortress, riseEnd: RISE_END };
})();
