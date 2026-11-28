param(
    [switch]$Preview,
    [string]$BlenderPath,
    [int]$Threads = 12,
    [int]$Samples = 42,
    [int]$MotionSamples = 14,
    [int]$Frames = 18
)

$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $env:TEMP 'AZZE-Blender'
New-Item -ItemType Directory -Force -Path $runtime | Out-Null
if (-not $BlenderPath) {
    $version = 'blender-4.5.3-windows-x64'
    $BlenderPath = Join-Path $runtime "$version/blender.exe"
    if (-not (Test-Path -LiteralPath $BlenderPath)) {
        $archive = Join-Path $runtime "$version.zip"
        curl.exe -fLsS --retry 2 -o $archive "https://download.blender.org/release/Blender4.5/$version.zip"
        if ($LASTEXITCODE -ne 0) { throw 'Blender portable download failed.' }
        tar.exe -xf $archive -C $runtime
        if ($LASTEXITCODE -ne 0) { throw 'Blender portable extraction failed.' }
    }
}

$textures = Join-Path $runtime 'textures'
$output = Join-Path $runtime $(if ($Preview) { 'draft' } else { 'production' })
$source = Join-Path $PSScriptRoot 'azze-laboratory.blend'
python (Join-Path $PSScriptRoot 'render_textures.py') $textures
if ($LASTEXITCODE -ne 0) { throw 'Could not prepare the screen textures.' }

$arguments = @('--background','--factory-startup','--threads',$Threads,
    '--python-exit-code',1,'--python',(Join-Path $PSScriptRoot 'render_lab.py'),
    '--','--textures',$textures,'--output',$output,'--source',$source,
    '--samples',$Samples,'--motion-samples',$MotionSamples,'--frames',$Frames)
if ($Preview) { $arguments += '--preview' }
& $BlenderPath @arguments
if ($LASTEXITCODE -ne 0) { throw 'Blender terminated with an error.' }
if (-not $Preview) {
    python (Join-Path $PSScriptRoot 'package_render.py') $output (Join-Path $project 'public/lab-media')
    if ($LASTEXITCODE -ne 0) { throw 'Could not package the website media.' }
}
Write-Output "Render output $output"

