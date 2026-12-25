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

(cd android && ./gradlew assembleDebug)
apk="releases/PewterFit-debug.apk"
mkdir -p releases
cp android/app/build/outputs/apk/debug/app-debug.apk "$apk"
echo "APK generada en $apk"
if [[ $1 != install ]]; then exit 0; fi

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
    echo "Hay varios dispositivos. Elige uno con npm run android:install -- SERIAL" >&2
    printf '  %s\n' "${authorized[@]}" >&2
    exit 1
  fi
  serial=${authorized[0]}
fi
if ! printf '%s\n' "${authorized[@]}" | grep -Fxq -- "$serial"; then
  echo "El dispositivo elegido no está conectado y autorizado." >&2
  exit 1
fi
if ! result=$(adb -s "$serial" install -r "$apk" 2>&1); then
  echo "$result" >&2
  if [[ "$result" == *INSTALL_FAILED_UPDATE_INCOMPATIBLE* || "$result" == *signatures* ]]; then
    echo "La firma no coincide. Vuelve a compilar con la clave original. Se conservó la instalación anterior." >&2
  fi
  exit 1
fi
echo "$result"
