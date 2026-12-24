export interface VehicleSpec {
  massKg: number;
  dragCoefficient: number;
  frontalAreaM2: number;
  rollingResistance: number;
  motorEfficiency: number;
  regenEfficiency: number;
  thermalCoefficientHeat: number;
  thermalCoefficientCold: number;
  usableCapacityKwh: number;
  batteryCapacityKwh: number;
}

export interface SegmentParams {
  distance: number; // horizontal metres
  grade: number; // rise / horizontal run
  speed: number; // km/h along the road
  temperature: number; // degrees Celsius
}

function check(x: number, min: number, max: number, label: string) {
  if (!Number.isFinite(x) || x < min || x > max) throw new RangeError('Invalid ' + label);
}

export class PhysicsEngine {
  private readonly vehicle: VehicleSpec;

  constructor(v: VehicleSpec) {
    check(v.massKg, 1, 100000, 'mass');
    check(v.dragCoefficient, 0.01, 2, 'drag');
    check(v.frontalAreaM2, 0.1, 30, 'area');
    check(v.rollingResistance, 0, 1, 'rolling coefficient');
    check(v.motorEfficiency, 0.01, 1, 'drivetrain efficiency');
    check(v.regenEfficiency, 0, 1, 'recovery efficiency');
    check(v.thermalCoefficientHeat, 0, 1, 'heat coefficient');
    check(v.thermalCoefficientCold, 0, 1, 'cold coefficient');
    check(v.batteryCapacityKwh, 0.1, 5000, 'battery');
    check(v.usableCapacityKwh, 0.1, v.batteryCapacityKwh, 'usable capacity');
    this.vehicle = { ...v };
  }

  calculateAeroForce(speed: number) {
    check(speed, 0, 500, 'speed');
    return 0.5 * 1.225 * this.vehicle.dragCoefficient * this.vehicle.frontalAreaM2 * (speed / 3.6) ** 2;
  }

  calculateRollingResistance(grade = 0) {
    check(grade, -1, 1, 'grade');
    return (this.vehicle.rollingResistance * this.vehicle.massKg * 9.81) / Math.hypot(1, grade);
  }

  calculateGradeForce(grade: number) {
    check(grade, -1, 1, 'grade');
    return (this.vehicle.massKg * 9.81 * grade) / Math.hypot(1, grade);
  }

  calculateThermalPenalty(t: number) {
    check(t, -90, 70, 'temperature');
    return (
      Math.max(t - 25, 0) * this.vehicle.thermalCoefficientHeat +
      Math.max(15 - t, 0) * this.vehicle.thermalCoefficientCold
    );
  }

  segment({ distance, grade, speed, temperature }: SegmentParams) {
    check(distance, 0, 40_000_000, 'distance');
    check(speed, 0.01, 500, 'speed');
    const drag = this.calculateAeroForce(speed);
    const rolling = this.calculateRollingResistance(grade);
    const gravity = this.calculateGradeForce(grade);
    const traction = drag + rolling + gravity;
    const roadM = distance * Math.hypot(1, grade);
    const work = (traction * roadM) / 3_600_000;
    const drive = Math.max(0, work) / this.vehicle.motorEfficiency;
    const recovered = Math.max(0, -work) * this.vehicle.regenEfficiency;
    // Interpret existing fractional coefficients relative to flat-road input
    // at the same speed. The auxiliary load stays positive during braking.
    const flatKw =
      ((drag + this.calculateRollingResistance()) * (speed / 3.6)) / (1000 * this.vehicle.motorEfficiency);
    const auxiliaryKw = flatKw * this.calculateThermalPenalty(temperature);
    const auxiliary = (auxiliaryKw * roadM) / (1000 * speed);
    return {
      drag,
      rolling,
      gravity,
      traction,
      roadM,
      work,
      drive,
      recovered,
      auxiliaryKw,
      auxiliary,
      net: drive + auxiliary - recovered,
    };
  }

  calculateSegmentEnergy(params: SegmentParams) {
    return this.segment(params).net;
  }
}
