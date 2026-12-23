import JSZip from "jszip";

function convertToKML(geoJson) {
  const parts = [
    `<?xml version="1.0" encoding="UTF-8"?>
  <kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
  <name>ProjectHub KMZ Results</name>
  <Style id="lineStyle">
    <LineStyle>
      <color>ff0000ff</color>
      <width>5</width>
    </LineStyle>
  </Style>
  `,
  ];

  const features = (geoJson && geoJson.features) || [];
  for (let i = 0; i < features.length; i++) {
    const feature = features[i];
    const props = feature.properties || {};
    const name = props.nokta_adi || "";
    const projectCode = props.proje_kodu || "";
    const yontem = props.yontem || "";
    const altYontem = props.alt_yontem || "";
    const calismaAmaci = props.calisma_amaci || "";
    const calismaTarihi = props.calisma_tarihi || "";

    const description = `<table border="1"><tr><td><b>Nokta adı:</b></td><td>${name}</td></tr><tr><td><b>Yöntem:</b></td><td>${yontem}</td></tr><tr><td><b>Alt Yöntem:</b></td><td>${altYontem}</td></tr><tr><td><b>Çalışma Amacı:</b></td><td>${calismaAmaci}</td></tr><tr><td><b>Proje Kodu:</b></td><td>${projectCode}</td></tr><tr><td><b>Çalışma Tarihi:</b></td><td>${calismaTarihi}</td></tr></table>`;

    const geom = feature.geometry;
    if (!geom) continue;

    if (geom.type === "Point") {
      const coordinates = geom.coordinates;
      parts.push(
        `<Placemark><name>${name} - ${projectCode}</name><description><![CDATA[${description}]]></description><Point><coordinates>${coordinates[0]},${coordinates[1]},0</coordinates></Point></Placemark>`,
      );
    } else if (geom.type === "LineString") {
      const coordinates = extractCoordinates(geom.coordinates);
      parts.push(
        `<Placemark><description><![CDATA[${description}]]></description><name>${name} - ${projectCode}</name><styleUrl>#lineStyle</styleUrl><LineString><coordinates>${coordinates}</coordinates></LineString></Placemark>`,
      );
    } else if (geom.type === "Polygon") {
      const coordinates = extractCoordinates(geom.coordinates[0]);
      parts.push(
        `<Placemark><description><![CDATA[${description}]]></description><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordinates}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`,
      );
    }
  }

  parts.push(`</Document></kml>`);
  return parts.join("");
}

function convertAndDownload(resPoints) {
  const zip = new JSZip();
  const kmlData = convertToKML(resPoints);
  zip.file("data.kml", kmlData);

  return zip.generateAsync({ type: "blob" }).then((blob) => {
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = "sonuclar" + new Date().toLocaleDateString() + ".kmz";
    link.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  });
}

// Kaynak koordinat dizisini yerinde değiştirmeden (mutate etmeden) ters çevirir
function extractCoordinates(coordinates) {
  return coordinates.map((coord) => [...coord].reverse().join(",")).join(" ");
}

function addLinestoCollection(res) {
  const basePoints = (res && res.resPoints) || res;
  const lines = (res && res.resLines) || [];
  const mergedFeatures = Array.isArray(basePoints?.features)
    ? basePoints.features.slice()
    : [];

  for (let i = 0; i < lines.length; i++) {
    const lineObject = lines[i];
    mergedFeatures.push({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: lineObject.line,
      },
      properties: {
        nokta_adi: lineObject.nokta_adi,
        yontem: lineObject.yontem,
        alt_yontem: lineObject.alt_yontem,
        proje_kodu: lineObject.proje_kodu,
        calisma_amaci: lineObject.calisma_amaci,
        calisma_tarihi: lineObject.calisma_tarihi,
      },
    });
  }

  return convertAndDownload({
    type: "FeatureCollection",
    features: mergedFeatures,
  });
}

export {
  convertToKML,
  convertAndDownload,
  extractCoordinates,
  addLinestoCollection,
};
