#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."

# El cambio de Node solo afecta a este proceso.
if ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 12) ? 0 : 1)'; then
  nvm_script="${NVM_DIR:-$HOME/.nvm}/nvm.sh"
  if [[ ! -s "$nvm_script" ]]; then
    echo "Capacitor requiere Node 22.12 o superior. Consulta el README." >&2
    exit 1
  fi
  source "$nvm_script" --no-use
  nvm use --silent
fi
set -uo pipefail

if [[ $1 == open ]]; then
  if [[ -z ${CAPACITOR_ANDROID_STUDIO_PATH:-} ]]; then
    for launcher in studio studio.sh android-studio; do
      if command -v "$launcher" >/dev/null; then
        export CAPACITOR_ANDROID_STUDIO_PATH="$(command -v "$launcher")"
        break
      fi
    done
  fi
  exec npx cap open android
fi

npm run build
npx cap sync android
if [[ $1 == sync ]]; then exit 0; fi

export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
if [[ -z ${JAVA_HOME:-} ]]; then
  for jdk in "$HOME"/.jdks/*21* /usr/lib/jvm/java-21-*; do
    if [[ -x "$jdk/bin/javac" ]]; then
      export JAVA_HOME="$jdk"
      break
    fi
  done
fi

package=lat.camiska.pewterfit
certificate() {
  apksigner verify --print-certs "$1" | awk '/^Signer #[0-9]+ certificate SHA-256 digest:/ {print $NF}'
}

mkdir -p releases
if [[ $1 == release || $1 == install:release ]]; then
  version=$(node -p "require('./package.json').version")
  expected=$(<android/release-cert.sha256)
  tools=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d |
    grep -E '/[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -n 1) || {
    echo "Instala Android SDK Build Tools para verificar la firma." >&2
    exit 1
  }
  export PATH="$tools:$PATH"
  (cd android && ./gradlew --no-configuration-cache :app:assembleRelease)
  source_apk=android/app/build/outputs/apk/release/app-release.apk
  apk="releases/PewterFit-$version.apk"
  signer=$(certificate "$source_apk")
  if [[ ! $expected =~ ^[0-9a-f]{64}$ || $signer != "$expected" ]]; then
    echo "Firma Release incorrecta. Se conserva la APK anterior." >&2
    exit 1
  fi
  metadata=$(aapt dump badging "$source_apk")
  if [[ $metadata != "package: name='$package' "* || $metadata != *" versionName='$version' "* ||
        $metadata == *"application-debuggable"* ]]; then
    echo "La identidad, la versión o el modo de la APK Release no son válidos." >&2
    exit 1
  fi
  echo "Firma Release verificada (SHA-256): $signer"
else
  (cd android && ./gradlew assembleDebug)
  source_apk=android/app/build/outputs/apk/debug/app-debug.apk
  apk="releases/PewterFit-debug.apk"
fi

# Publicar solo una copia local completa.
temp=$(mktemp -d releases/.apk-XXXXXXXX)
trap 'rm -f "$temp/new.apk" "$temp/installed.apk"; rmdir "$temp"' EXIT
cp "$source_apk" "$temp/new.apk"
mv "$temp/new.apk" "$apk"
echo "APK generada en $apk"
if [[ $1 != install && $1 != install:release ]]; then exit 0; fi

export PATH="$ANDROID_HOME/platform-tools:$PATH"
devices=$(adb devices)
mapfile -t authorized < <(awk '$2 == "device" {print $1}' <<< "$devices")
serial=${2:-${ANDROID_SERIAL:-}}
if (( ${#authorized[@]} == 0 )); then
  echo "No hay dispositivos autorizados en adb. La APK está en $apk." >&2
  exit 1
fi
if [[ -z "$serial" ]]; then
  if (( ${#authorized[@]} != 1 )); then
    echo "Hay varios dispositivos. Elige uno con npm run android:$1 -- SERIAL" >&2
    printf '  %s\n' "${authorized[@]}" >&2
    exit 1
  fi
  serial=${authorized[0]}
fi
if ! printf '%s\n' "${authorized[@]}" | grep -Fxq -- "$serial"; then
  echo "El dispositivo elegido no está conectado y autorizado." >&2
  exit 1
fi
if [[ $1 == install:release ]]; then
  # Comparar antes de solicitar la actualización. Leer únicamente el APK base.
  packages=$(adb -s "$serial" shell pm list packages --user current "$package" | tr -d '\r')
  if grep -Fxq "package:$package" <<< "$packages"; then
    paths=$(adb -s "$serial" shell pm path --user current "$package" | tr -d '\r')
    base=$(awk -F 'package:' '/\/base\.apk$/ {print $2; exit}' <<< "$paths")
    if [[ -z $base ]] || ! adb -s "$serial" pull "$base" "$temp/installed.apk" ||
        ! installed=$(certificate "$temp/installed.apk"); then
      echo "No se pudo verificar la aplicación instalada. Se cancela la actualización." >&2
      exit 1
    fi
    if [[ $installed != "$expected" ]]; then
      echo "Firma incompatible. Exporta los datos JSON y los vídeos ZIP desde la aplicación instalada. Se conserva la instalación." >&2
      exit 1
    fi
  elif [[ -n $packages ]]; then
    echo "No se pudo determinar la instalación actual. Se cancela la actualización." >&2
    exit 1
  fi
fi
if ! result=$(adb -s "$serial" install -r "$apk" 2>&1); then
  echo "$result" >&2
  if [[ "$result" == *INSTALL_FAILED_UPDATE_INCOMPATIBLE* || "$result" == *signatures* ]]; then
    echo "La firma no coincide. Vuelve a compilar con la clave original. Se conservó la instalación anterior." >&2
  fi
  exit 1
fi
echo "$result"
if [[ $1 == install:release ]]; then
  adb -s "$serial" shell am start -W -n "$package/.MainActivity"
fi
