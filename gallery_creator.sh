#!/bin/bash
# Print entries for a set's photos list in _data/photography.yml.
set -eu

if [ "$#" -eq 0 ]; then
  set -- assets/image/2019_beysehir/*W.webp assets/image/2016_beysehir/*W.webp
fi

ruby -rjson -e '
  ARGV.each do |path|
    abort "Missing image: #{path}" unless File.file?(path)
    puts "          - image: #{path.delete_prefix("./").to_json}"
  end
' "$@"
