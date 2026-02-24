const Hospital = require("../models/Hospital");
const Appointment = require("../models/Appointment.js");

// @desc    Get all hospitals
// @route   GET /api/v1/hospitals
// @access  Public
exports.getHospitals = async (req, res, next) => {
  let query;

  // 1. Copy req.query
  const reqQuery = { ...req.query };

  // 2. Fields to exclude from filtering
  const removeFields = ["select", "sort", "page", "limit"];
  removeFields.forEach((param) => delete reqQuery[param]);

  // 3. Create query string & Add $ sign for operators
  let queryStr = JSON.stringify(reqQuery);
  // แก้ไข: เปลี่ยน ltg เป็น lte และใช้ backticks ครอบ $${match}
  queryStr = queryStr.replace(
    /\b(gt|gte|lt|lte|in)\b/g,
    (match) => `$${match}`,
  );

  // 4. Finding resource
  const filter = JSON.parse(queryStr);
  query = Hospital.find(filter).populate("appointments");

  // 5. Select Fields
  if (req.query.select) {
    const fields = req.query.select.split(",").join(" ");
    query = query.select(fields);
  }

  // 6. Sort
  if (req.query.sort) {
    const sortBy = req.query.sort.split(",").join(" ");
    query = query.sort(sortBy);
  } else {
    query = query.sort("-createdAt");
  }

  // 7. Pagination Logic (แก้ไขเครื่องหมายที่หายไป)
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 25;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;

  try {
    // แก้ไข: นับจำนวนตาม filter จริงๆ
    const total = await Hospital.countDocuments(filter);

    query = query.skip(startIndex).limit(limit);

    // Execute query
    const hospitals = await query;

    // Pagination result
    const pagination = {};

    if (endIndex < total) {
      pagination.next = { page: page + 1, limit };
    }

    if (startIndex > 0) {
      pagination.prev = { page: page - 1, limit };
    }

    res.status(200).json({
      success: true,
      count: hospitals.length,
      pagination,
      data: hospitals,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @desc    Get single hospital
// @route   GET /api/v1/hospitals/:id
// @access  Public
exports.getHospital = async (req, res, next) => {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) {
      res.status(400).json({ success: false });
    }
    res.status(200).json({ success: true, data: hospital });
  } catch {
    res.status(400).json({ success: false });
  }
};

// @desc    Create new hospital
// @route   POST /api/v1/hospitals
// @access  Private
exports.createHospital = async (req, res, next) => {
  const hospital = await Hospital.create(req.body);
  res.status(200).json({ success: true, data: hospital });
};

// @desc    Update hospital
// @route   PUT /api/v1/hospitals/:id
// @access  Private
exports.updateHospital = async (req, res, next) => {
  try {
    const hospital = await Hospital.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!hospital) return res.status(400).json({ success: false });
    res.status(200).json({ success: true, data: hospital });
  } catch {
    res.status(400).json({ success: false });
  }
};
// @desc    Delete hospital
// @route   DELETE /api/v1/hospitals/:id
// @access  Private
exports.deleteHospital = async (req, res, next) => {
  try {
    // 1. เพิ่ม await เพื่อให้ได้ข้อมูลจริงมาเช็ค
    const hospital = await Hospital.findById(req.params.id);

    // 2. ถ้าไม่พบโรงพยาบาล ให้ส่ง 404 (Not Found) จะเหมาะสมกว่า 400
    if (!hospital) {
      return res.status(404).json({ 
        success: false, 
        message: `Hospital not found with id of ${req.params.id}` 
      });
    }

    // 3. ลบนัดหมายที่เกี่ยวข้องทั้งหมดก่อน (Cascade Delete)
    await Appointment.deleteMany({ hospital: req.params.id });

    // 4. ลบโรงพยาบาล
    await hospital.deleteOne(); // หรือใช้ Hospital.deleteOne({ _id: req.params.id });

    res.status(200).json({ success: true, data: {} });
  } catch (err) {
    // 5. เพิ่ม err ใน catch เพื่อความชัดเจน
    console.error(err);
    return res.status(400).json({ success: false, message: err.message });
  }
};
