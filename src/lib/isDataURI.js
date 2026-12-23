import assertString from './util/assertString';
import isBase64 from './isBase64';

const validMediaType = /^[a-z]+\/[a-z0-9\-\+\._]+$/i;

const validAttribute = /^[a-z\-]+=[a-z0-9\-]+$/i;

const validData = /^[a-z0-9!\$&'\(\)\*\+,;=\-\._~:@\/\?%\s]*$/i;

export default function isDataURI(str) {
  assertString(str);
  let data = str.split(',');
  if (data.length < 2) {
    return false;
  }
  const attributes = data.shift().trim().split(';');
  const schemeAndMediaType = attributes.shift();
  if (schemeAndMediaType.slice(0, 5) !== 'data:') {
    return false;
  }
  const mediaType = schemeAndMediaType.slice(5);
  if (mediaType !== '' && !validMediaType.test(mediaType)) {
    return false;
  }
  let base64 = false;
  for (let i = 0; i < attributes.length; i++) {
    if (i === attributes.length - 1 && attributes[i].toLowerCase() === 'base64') {
      base64 = true;
    } else if (!validAttribute.test(attributes[i])) {
      return false;
    }
  }
  if (base64) {
    if (data.length !== 1) {
      return false;
    }
    let payload;
    try {
      payload = decodeURIComponent(data[0]).replace(/\s/g, '');
    } catch (e) {
      return false;
    }
    if (payload.length % 4 === 0) {
      payload = payload.replace(/={1,2}$/, '');
    }
    return payload.length % 4 !== 1 && isBase64(payload, { padding: false });
  }
  for (let i = 0; i < data.length; i++) {
    if (!validData.test(data[i])) {
      return false;
    }
  }
  return true;
}
