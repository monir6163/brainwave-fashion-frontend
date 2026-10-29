const { createSlice } = require("@reduxjs/toolkit");

const searchImageSlice = createSlice({
  name: "searchImage",
  initialState: {
    image: null,
  },
  reducers: {
    setSearchImage: (state, action) => {
      state.image = action.payload;
    },
  },
});

export const { setSearchImage } = searchImageSlice.actions;
export default searchImageSlice.reducer;
