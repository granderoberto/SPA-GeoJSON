import { get } from './apiClient';

const getNilList = () => get('/nil');

const getNilChoroplethData = () => get('/maps/choropleth-nil');

export { getNilList, getNilChoroplethData };