-- Gneef look, round 1: lighting + v13-style city plaza (glass towers, cream tiles, blocky trees)
-- Hero stands at the origin facing -Z (toward the camera); the city sits behind him at +Z.
local L = game:GetService("Lighting")
for _, c in ipairs(L:GetChildren()) do c:Destroy() end
L.ClockTime = 14.5
L.GeographicLatitude = 35
L.Brightness = 3
L.Ambient = Color3.fromRGB(85, 90, 105)
L.OutdoorAmbient = Color3.fromRGB(140, 145, 160)
L.EnvironmentDiffuseScale = 1
L.EnvironmentSpecularScale = 1
L.GlobalShadows = true
L.ShadowSoftness = 0.12
L.ExposureCompensation = 0.15

local function add(class, props, parent)
	local o = Instance.new(class)
	for k, v in pairs(props) do o[k] = v end
	o.Parent = parent
	return o
end

add("Sky", { Name = "Sky", SunAngularSize = 14, MoonAngularSize = 8, StarCount = 0 }, L)
add("Atmosphere", { Density = 0.28, Offset = 0.08, Color = Color3.fromRGB(200, 222, 255), Decay = Color3.fromRGB(110, 150, 205), Glare = 0.15, Haze = 1.4 }, L)
add("BloomEffect", { Intensity = 0.55, Size = 28, Threshold = 1.4 }, L)
add("ColorCorrectionEffect", { Saturation = 0.22, Contrast = 0.12, Brightness = 0.02, TintColor = Color3.fromRGB(255, 251, 244) }, L)
add("SunRaysEffect", { Intensity = 0.05, Spread = 0.55 }, L)
add("DepthOfFieldEffect", { Name = "DOF", FarIntensity = 0.18, FocusDistance = 10, InFocusRadius = 14, NearIntensity = 0 }, L)

-- clean workspace except camera / terrain
for _, c in ipairs(workspace:GetChildren()) do
	if not (c:IsA("Camera") or c:IsA("Terrain")) then c:Destroy() end
end
local clouds = workspace.Terrain:FindFirstChildOfClass("Clouds") or add("Clouds", {}, workspace.Terrain)
clouds.Cover = 0.42
clouds.Density = 0.55
clouds.Color = Color3.fromRGB(255, 255, 255)

local set = add("Folder", { Name = "Set" }, workspace)

local function part(props, parent)
	props.Anchored = true
	props.TopSurface = Enum.SurfaceType.Smooth
	props.BottomSurface = Enum.SurfaceType.Smooth
	return add(props.Shape and "Part" or "Part", props, parent or set)
end

-- ground: cream plaza tiles with grout lines
local plaza = add("Model", { Name = "Plaza" }, set)
part({ Name = "PlazaBase", Size = Vector3.new(260, 1, 120), CFrame = CFrame.new(0, -0.5, 30), Color = Color3.fromRGB(236, 228, 210), Material = Enum.Material.SmoothPlastic, Reflectance = 0.04 }, plaza)
local grout = Color3.fromRGB(205, 194, 172)
for x = -64, 64, 8 do
	part({ Name = "GroutX", Size = Vector3.new(0.25, 0.04, 120), CFrame = CFrame.new(x, 0.01, 30), Color = grout, Material = Enum.Material.SmoothPlastic, CanCollide = false }, plaza)
end
for z = -28, 88, 8 do
	part({ Name = "GroutZ", Size = Vector3.new(130, 0.04, 0.25), CFrame = CFrame.new(0, 0.01, z), Color = grout, Material = Enum.Material.SmoothPlastic, CanCollide = false }, plaza)
end
-- road + far ground beyond the plaza
part({ Name = "Road", Size = Vector3.new(400, 1, 30), CFrame = CFrame.new(0, -0.55, 105), Color = Color3.fromRGB(70, 72, 78), Material = Enum.Material.Asphalt }, set)
part({ Name = "FarGround", Size = Vector3.new(800, 1, 600), CFrame = CFrame.new(0, -0.6, 300), Color = Color3.fromRGB(210, 205, 195), Material = Enum.Material.Concrete }, set)
part({ Name = "NearGround", Size = Vector3.new(800, 1, 300), CFrame = CFrame.new(0, -0.6, -170), Color = Color3.fromRGB(225, 218, 200), Material = Enum.Material.Concrete }, set)
task.wait()

-- glass tower with light mullion grid on the faces that look at the camera
local mull = Color3.fromRGB(196, 204, 214)
local function glassTower(name, cx, cz, w, d, h, glass)
	local m = add("Model", { Name = name }, set)
	part({ Name = "Core", Size = Vector3.new(w, h, d), CFrame = CFrame.new(cx, h / 2, cz), Color = glass, Material = Enum.Material.Glass, Reflectance = 0.35, Transparency = 0 }, m)
	local fz = cz - d / 2 - 0.15
	for x = -w / 2, w / 2 + 0.01, 5 do
		part({ Name = "MV", Size = Vector3.new(0.45, h, 0.4), CFrame = CFrame.new(cx + x, h / 2, fz), Color = mull, Material = Enum.Material.SmoothPlastic, CanCollide = false }, m)
	end
	for y = 0, h, 7 do
		part({ Name = "MH", Size = Vector3.new(w + 0.4, 0.5, 0.45), CFrame = CFrame.new(cx, y, fz), Color = mull, Material = Enum.Material.SmoothPlastic, CanCollide = false }, m)
	end
	for _, sx in ipairs({ -1, 1 }) do
		local fx = cx + sx * (w / 2 + 0.15)
		for z = -d / 2, d / 2 + 0.01, 5 do
			part({ Name = "SV", Size = Vector3.new(0.4, h, 0.45), CFrame = CFrame.new(fx, h / 2, cz + z), Color = mull, Material = Enum.Material.SmoothPlastic, CanCollide = false }, m)
		end
		for y = 0, h, 7 do
			part({ Name = "SH", Size = Vector3.new(0.45, 0.5, d + 0.4), CFrame = CFrame.new(fx, y, cz), Color = mull, Material = Enum.Material.SmoothPlastic, CanCollide = false }, m)
		end
	end
	part({ Name = "Roof", Size = Vector3.new(w + 1, 1.5, d + 1), CFrame = CFrame.new(cx, h + 0.75, cz), Color = mull, Material = Enum.Material.SmoothPlastic }, m)
	task.wait()
	return m
end

local function roundTower(name, cx, cz, r, h, glass)
	local m = add("Model", { Name = name }, set)
	part({ Name = "Core", Shape = Enum.PartType.Cylinder, Size = Vector3.new(h, r * 2, r * 2), CFrame = CFrame.new(cx, h / 2, cz) * CFrame.Angles(0, 0, math.rad(90)), Color = glass, Material = Enum.Material.Glass, Reflectance = 0.35 }, m)
	for y = 0, h, 7 do
		part({ Name = "Ring", Shape = Enum.PartType.Cylinder, Size = Vector3.new(0.5, r * 2 + 0.6, r * 2 + 0.6), CFrame = CFrame.new(cx, y, cz) * CFrame.Angles(0, 0, math.rad(90)), Color = mull, Material = Enum.Material.SmoothPlastic, CanCollide = false }, m)
	end
	for a = 0, 359, 15 do
		local rad = math.rad(a)
		part({ Name = "Rib", Size = Vector3.new(0.4, h, 0.4), CFrame = CFrame.new(cx + math.cos(rad) * (r + 0.15), h / 2, cz + math.sin(rad) * (r + 0.15)), Color = mull, Material = Enum.Material.SmoothPlastic, CanCollide = false }, m)
	end
	task.wait()
	return m
end

-- beige stone building with dark windows (classic block, left of frame in v13)
local function stoneBlock(name, cx, cz, w, d, h)
	local m = add("Model", { Name = name }, set)
	part({ Name = "Body", Size = Vector3.new(w, h, d), CFrame = CFrame.new(cx, h / 2, cz), Color = Color3.fromRGB(214, 196, 162), Material = Enum.Material.SmoothPlastic }, m)
	local fz = cz - d / 2 - 0.1
	for y = 6, h - 6, 9 do
		for x = -w / 2 + 4, w / 2 - 4, 6 do
			part({ Name = "Win", Size = Vector3.new(3, 5, 0.3), CFrame = CFrame.new(cx + x, y, fz), Color = Color3.fromRGB(45, 70, 110), Material = Enum.Material.Glass, Reflectance = 0.3 }, m)
			part({ Name = "Sill", Size = Vector3.new(3.6, 0.5, 0.6), CFrame = CFrame.new(cx + x, y - 2.7, fz - 0.15), Color = Color3.fromRGB(235, 225, 205), Material = Enum.Material.SmoothPlastic }, m)
		end
	end
	part({ Name = "Cornice", Size = Vector3.new(w + 2, 1.5, d + 2), CFrame = CFrame.new(cx, h, cz), Color = Color3.fromRGB(235, 225, 205), Material = Enum.Material.SmoothPlastic }, m)
	task.wait()
	return m
end

local blue = Color3.fromRGB(38, 92, 170)
local blue2 = Color3.fromRGB(30, 70, 140)
local blue3 = Color3.fromRGB(55, 115, 190)
glassTower("TowerA", -34, 135, 40, 30, 150, blue)
roundTower("TowerRound", 26, 140, 20, 120, blue3)
glassTower("TowerB", 70, 160, 36, 30, 175, blue2)
glassTower("TowerC", -85, 175, 40, 30, 130, blue3)
stoneBlock("StoneA", -78, 120, 34, 24, 70)
stoneBlock("StoneB", 0, 200, 40, 24, 95)
glassTower("TowerD", 125, 140, 36, 30, 110, blue)
glassTower("TowerE", -140, 150, 36, 30, 160, blue2)

-- blocky low-poly trees (flat leafy slabs like Gneef's plaza trees)
local trunkC = Color3.fromRGB(110, 78, 50)
local leafA = Color3.fromRGB(96, 140, 70)
local leafB = Color3.fromRGB(70, 110, 52)
local function tree(x, z, s)
	local m = add("Model", { Name = "Tree" }, set)
	part({ Name = "Trunk", Size = Vector3.new(0.9, 9, 0.9) * s, CFrame = CFrame.new(x, 4.5 * s, z), Color = trunkC, Material = Enum.Material.Wood }, m)
	local rng = Random.new(x * 31 + z)
	for i = 1, 5 do
		local w = rng:NextNumber(4, 6.5) * s
		part({ Name = "Leaf", Size = Vector3.new(w, rng:NextNumber(1.6, 2.4) * s, w * rng:NextNumber(0.8, 1.1)),
			CFrame = CFrame.new(x + rng:NextNumber(-1.6, 1.6) * s, (8 + i * 0.9 + rng:NextNumber(-0.4, 0.4)) * s, z + rng:NextNumber(-1.6, 1.6) * s) * CFrame.Angles(rng:NextNumber(-0.2, 0.2), rng:NextNumber(0, 1.5), rng:NextNumber(-0.2, 0.2)),
			Color = (i % 2 == 0) and leafA or leafB, Material = Enum.Material.SmoothPlastic }, m)
	end
end
for _, p in ipairs({ { -22, 40 }, { 22, 44 }, { -48, 60 }, { 46, 64 }, { -12, 78 }, { 14, 82 }, { -70, 86 }, { 70, 88 } }) do
	tree(p[1], p[2], 1)
end

-- planters with bushes around the plaza
local function planter(x, z, w, d)
	local m = add("Model", { Name = "Planter" }, set)
	part({ Name = "Box", Size = Vector3.new(w, 1.6, d), CFrame = CFrame.new(x, 0.8, z), Color = Color3.fromRGB(200, 190, 170), Material = Enum.Material.SmoothPlastic }, m)
	part({ Name = "Soil", Size = Vector3.new(w - 0.6, 0.2, d - 0.6), CFrame = CFrame.new(x, 1.62, z), Color = Color3.fromRGB(80, 60, 40), Material = Enum.Material.SmoothPlastic }, m)
	local rng = Random.new(x + z * 7)
	for i = 1, math.floor(w / 2.2) do
		local b = rng:NextNumber(1.6, 2.4)
		part({ Name = "Bush", Shape = Enum.PartType.Ball, Size = Vector3.new(b, b, b), CFrame = CFrame.new(x - w / 2 + 1.2 + (i - 1) * 2.2, 1.7 + b * 0.3, z + rng:NextNumber(-0.4, 0.4)), Color = leafB, Material = Enum.Material.SmoothPlastic }, m)
	end
end
planter(-16, 26, 10, 3)
planter(16, 28, 10, 3)
planter(-36, 50, 12, 3)
planter(36, 52, 12, 3)

-- lamp posts
local function lamp(x, z)
	local m = add("Model", { Name = "Lamp" }, set)
	part({ Name = "Pole", Size = Vector3.new(0.5, 12, 0.5), CFrame = CFrame.new(x, 6, z), Color = Color3.fromRGB(40, 45, 50), Material = Enum.Material.Metal }, m)
	part({ Name = "Head", Size = Vector3.new(1.4, 1, 1.4), CFrame = CFrame.new(x, 12.4, z), Color = Color3.fromRGB(245, 240, 220), Material = Enum.Material.Neon }, m)
end
lamp(-8, 36); lamp(8, 36); lamp(-30, 70); lamp(30, 70)

return "built " .. #set:GetDescendants() .. " instances"
