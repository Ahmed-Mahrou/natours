const AppError = require('../util/appError');
const ApiFeatures = require('../util/apiFeatures');

exports.createOne = (Model) => async (req, res, next) => {
  const doc = await Model.create(req.body);
  res.status(201).json({
    status: 'success',
    data: {
      data: doc,
    },
  });
};

exports.deleteOne = (Model) => async (req, res, next) => {
  const doc = await Model.findByIdAndDelete(req.params.id);
  if (!doc) {
    throw new AppError('No document found with that id', 404);
  }
  res.status(204).json({
    status: 'success',
    data: null,
  });
};

exports.updateOne = (Model) => async (req, res, next) => {
  const updatedDocument = await Model.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      returnDocument: 'after',
      runValidators: true,
    },
  );
  if (!updatedDocument) {
    throw new AppError('there is no document with that id', 404);
  }
  res.status(200).json({
    status: 'success',
    data: {
      data: updatedDocument,
    },
  });
};

exports.findOne = (Model, popObj) => async (req, res, next) => {
  let query = Model.findById(req.params.id);
  if (popObj) {
    query = query.populate(popObj);
  }
  const doc = await query.lean();
  if (!doc) {
    throw new AppError('No document found with that id', 404);
  }
  res.status(200).json({
    status: 'success',
    data: {
      data: doc,
    },
  });
};

exports.findMany = (Model) => async (req, res, next) => {
  const filterObj = req.params.tourId ? { tour: req.params.tourId } : {};
  const docsNum = await Model.countDocuments();
  const features = new ApiFeatures(Model.find(filterObj), req.query)
    .filter()
    .sort()
    .paginate(docsNum)
    .limit();
  const docs = await features.query;
  res.status(200).json({
    status: 'success',
    results: docs.length,
    data: {
      data: docs,
    },
  });
};
